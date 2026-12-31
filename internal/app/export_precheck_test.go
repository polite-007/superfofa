package app

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"testing"

	"myproject/internal/model"
)

func TestExportModelDefaultsCompile(t *testing.T) {
	_ = model.ExportTask{}
	_ = model.ExportTaskItem{}
	_ = model.ExportPrecheckReq{}
	_ = model.ExportPrecheckResult{}
	_ = model.CreateExportTaskReq{}
}

func TestPrecheckTextDomainDedupesAndCollectsInvalids(t *testing.T) {
	a := NewApp()
	result, err := a.precheckExport(model.ExportPrecheckReq{
		Source:    model.ExportSourceText,
		InputType: model.ExportInputDomain,
		Text:      "Example.com\nexample.com\ninvalid domain\nfoo.bar\n",
	})
	if err != nil {
		t.Fatalf("precheck returned error: %v", err)
	}
	if result.ValidItems != 2 {
		t.Fatalf("expected 2 valid items, got %d", result.ValidItems)
	}
	if result.DuplicateItems != 1 {
		t.Fatalf("expected 1 duplicate item, got %d", result.DuplicateItems)
	}
	if result.InvalidItems != 1 {
		t.Fatalf("expected 1 invalid item, got %d", result.InvalidItems)
	}
	if len(result.NormalizedItems) != 2 || result.NormalizedItems[0] != "example.com" {
		t.Fatalf("unexpected normalized items: %#v", result.NormalizedItems)
	}
}

func TestPrecheckQuerySourceKeepsSingleSyntaxItem(t *testing.T) {
	a := NewApp()
	result, err := a.precheckExport(model.ExportPrecheckReq{
		Source:    model.ExportSourceQuery,
		InputType: model.ExportInputSyntax,
		Text:      `app="nginx"`,
	})
	if err != nil {
		t.Fatalf("precheck returned error: %v", err)
	}
	if result.ValidItems != 1 || len(result.NormalizedItems) != 1 {
		t.Fatalf("unexpected query precheck result: %#v", result)
	}
}

func TestPrecheckQuerySourceEstimatesTotalWithTimeRangeQuery(t *testing.T) {
	a := NewApp()
	var queried []string
	a.exportQueryCount = func(_ context.Context, query string) (int, error) {
		queried = append(queried, query)
		switch query {
		case `app="nginx" && after="2024-01-01" && before="2024-01-31"`:
			return 120, nil
		case `domain="example.com" && after="2024-01-01" && before="2024-01-31"`:
			return 30, nil
		}
		return 0, errors.New("unexpected query: " + query)
	}
	result, err := a.precheckExport(model.ExportPrecheckReq{
		Source:    model.ExportSourceQuery,
		InputType: model.ExportInputSyntax,
		Text:      "app=\"nginx\"\ndomain=\"example.com\"",
		TimeRange: model.ExportTimeRange{Preset: "custom", Start: "2024-01-01", End: "2024-01-31"},
	})
	if err != nil {
		t.Fatalf("precheck returned error: %v", err)
	}
	if result.EstimatedTotal != 150 {
		t.Fatalf("expected estimated total 150, got %d", result.EstimatedTotal)
	}
	if result.EstimateError != "" {
		t.Fatalf("expected no estimate error, got %q", result.EstimateError)
	}
	if len(queried) != 2 {
		t.Fatalf("expected 2 count queries, got %d: %#v", len(queried), queried)
	}
}

func TestPrecheckQuerySourceReturnsEstimateErrorWithoutFailing(t *testing.T) {
	a := NewApp()
	a.exportQueryCount = func(_ context.Context, query string) (int, error) {
		return 0, errors.New("network down")
	}
	result, err := a.precheckExport(model.ExportPrecheckReq{
		Source:    model.ExportSourceQuery,
		InputType: model.ExportInputSyntax,
		Text:      `app="nginx"`,
	})
	if err != nil {
		t.Fatalf("precheck should not fail on estimate error, got: %v", err)
	}
	if result.ValidItems != 1 {
		t.Fatalf("expected valid items to be preserved, got %d", result.ValidItems)
	}
	if result.EstimateError == "" {
		t.Fatal("expected estimate error to be reported")
	}
}

func TestPrecheckTextSourceEstimatesTotalWithWrappedQuery(t *testing.T) {
	a := NewApp()
	a.exportQueryCount = func(_ context.Context, query string) (int, error) {
		if query != `domain="example.com"` {
			t.Fatalf("unexpected query %q", query)
		}
		return 7, nil
	}
	result, err := a.precheckExport(model.ExportPrecheckReq{
		Source:    model.ExportSourceText,
		InputType: model.ExportInputDomain,
		Text:      "example.com",
	})
	if err != nil {
		t.Fatalf("precheck returned error: %v", err)
	}
	if result.EstimatedTotal != 7 || result.EstimatedItems != 1 || result.EstimateTruncated {
		t.Fatalf("unexpected estimate result: %#v", result)
	}
}

func TestPrecheckEstimateOnlyQueriesFirstFiftyItems(t *testing.T) {
	a := NewApp()
	text := make([]string, 0, 60)
	for i := 1; i <= 60; i++ {
		text = append(text, fmt.Sprintf("10.0.0.%d", i))
	}
	var queried []string
	a.exportQueryCount = func(_ context.Context, query string) (int, error) {
		queried = append(queried, query)
		return 1, nil
	}
	result, err := a.precheckExport(model.ExportPrecheckReq{
		Source:    model.ExportSourceText,
		InputType: model.ExportInputIP,
		Text:      strings.Join(text, "\n"),
	})
	if err != nil {
		t.Fatalf("precheck returned error: %v", err)
	}
	if result.ValidItems != 60 {
		t.Fatalf("expected 60 valid items, got %d", result.ValidItems)
	}
	if result.EstimatedItems != 50 || !result.EstimateTruncated {
		t.Fatalf("expected estimate to be truncated at 50, got %#v", result)
	}
	if result.EstimatedTotal != 50 {
		t.Fatalf("expected estimated total 50, got %d", result.EstimatedTotal)
	}
	if len(queried) != 50 {
		t.Fatalf("expected 50 count queries, got %d", len(queried))
	}
	if queried[0] != `ip="10.0.0.1"` || queried[49] != `ip="10.0.0.50"` {
		t.Fatalf("unexpected queried range: %q .. %q", queried[0], queried[49])
	}
}

func TestPrecheckQuerySourceReusesKnownTotalWhenTimeRangeInactive(t *testing.T) {
	a := NewApp()
	a.exportQueryCount = func(_ context.Context, query string) (int, error) {
		t.Fatalf("should reuse known total without querying FOFA, got query %q", query)
		return 0, nil
	}
	result, err := a.precheckExport(model.ExportPrecheckReq{
		Source:     model.ExportSourceQuery,
		InputType:  model.ExportInputSyntax,
		Text:       `app="nginx"`,
		KnownTotal: 8888,
	})
	if err != nil {
		t.Fatalf("precheck returned error: %v", err)
	}
	if result.EstimatedTotal != 8888 || result.EstimatedItems != 1 || result.EstimateTruncated || result.EstimateError != "" {
		t.Fatalf("unexpected estimate result: %#v", result)
	}
	if !result.TotalReused {
		t.Fatal("expected total to be marked as reused")
	}
	if result.TaskName == "" {
		t.Fatal("expected default task name to be generated")
	}
}

func TestPrecheckQuerySourceQueriesAgainWhenTimeRangeChanged(t *testing.T) {
	a := NewApp()
	var queried []string
	a.exportQueryCount = func(_ context.Context, query string) (int, error) {
		queried = append(queried, query)
		return 42, nil
	}
	result, err := a.precheckExport(model.ExportPrecheckReq{
		Source:     model.ExportSourceQuery,
		InputType:  model.ExportInputSyntax,
		Text:       `app="nginx"`,
		KnownTotal: 8888,
		TimeRange:  model.ExportTimeRange{Preset: "month-3"},
	})
	if err != nil {
		t.Fatalf("precheck returned error: %v", err)
	}
	if result.EstimatedTotal != 42 {
		t.Fatalf("expected fresh estimate 42, got %d", result.EstimatedTotal)
	}
	if result.TotalReused {
		t.Fatal("expected total not to be marked as reused")
	}
	if len(queried) != 1 || !strings.Contains(queried[0], "after=") {
		t.Fatalf("expected one time-ranged query, got %#v", queried)
	}
}
