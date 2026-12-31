package app

import (
	"context"
	"fmt"
	"regexp"
	"strings"
	"time"

	"github.com/polite-007/toolbox/fofa"

	"myproject/internal/model"
)

var (
	ipv4Pattern   = regexp.MustCompile(`^(?:\d{1,3}\.){3}\d{1,3}$`)
	hostPattern   = regexp.MustCompile(`^[A-Za-z0-9.-]+:\d+$`)
	domainPattern = regexp.MustCompile(`^(?i)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$`)
)

// maxEstimateItems 预估下载数量时最多实时查询的条目数，避免条目过多时预检过慢、请求数过大。
const maxEstimateItems = 50

func (a *App) precheckExport(req model.ExportPrecheckReq) (model.ExportPrecheckResult, error) {
	text := strings.ReplaceAll(req.Text, "\r\n", "\n")
	lines := strings.Split(text, "\n")
	result := model.ExportPrecheckResult{
		TaskName:   strings.TrimSpace(req.TaskName),
		Source:     req.Source,
		InputType:  req.InputType,
		TotalLines: len(lines),
	}
	seen := map[string]struct{}{}
	for _, raw := range lines {
		normalized, ok := normalizeExportItem(req.InputType, raw)
		if strings.TrimSpace(raw) == "" {
			continue
		}
		if !ok {
			result.InvalidItems++
			if len(result.InvalidExamples) < 5 {
				result.InvalidExamples = append(result.InvalidExamples, strings.TrimSpace(raw))
			}
			continue
		}
		if _, exists := seen[normalized]; exists {
			result.DuplicateItems++
			continue
		}
		seen[normalized] = struct{}{}
		result.NormalizedItems = append(result.NormalizedItems, normalized)
	}
	result.ValidItems = len(result.NormalizedItems)
	if result.ValidItems == 0 {
		return result, fmt.Errorf("没有可导出的有效%s输入", req.InputType)
	}
	if req.KnownTotal > 0 && req.Source == model.ExportSourceQuery && !exportTimeRangeActive(req.TimeRange) {
		result.EstimatedTotal = req.KnownTotal
		result.EstimatedItems = result.ValidItems
		result.TotalReused = true
	} else {
		result.EstimatedTotal, result.EstimatedItems, result.EstimateTruncated, result.EstimateError = a.estimateExportTotal(result.NormalizedItems, req.InputType, req.TimeRange)
	}
	if result.TaskName == "" {
		result.TaskName = defaultExportTaskName(req.Source, req.InputType, req.SourceFileName)
	}
	return result, nil
}

// exportTimeRangeActive 时间范围是否会实际拼接到查询语法中（与 buildExportQuery 的判断一致）
func exportTimeRangeActive(tr model.ExportTimeRange) bool {
	start, end := exportTimeRangeBounds(tr, time.Now().UTC())
	return start != "" || end != ""
}

// estimateExportTotal 按拼接时间范围后的语法逐条查询 FOFA 结果总数并累加，最多查询前 maxEstimateItems 条。
// 查询失败不阻塞预检，只把错误信息带回前端提示。
func (a *App) estimateExportTotal(items []string, inputType string, tr model.ExportTimeRange) (int, int, bool, string) {
	totalItems := len(items)
	truncated := totalItems > maxEstimateItems
	if len(items) > maxEstimateItems {
		items = items[:maxEstimateItems]
	}
	total := 0
	for _, item := range items {
		query := buildExportQuery(inputType, item, tr)
		count, err := a.countExportQuery(query)
		if err != nil {
			return total, len(items), truncated, fmt.Sprintf("语法 %q 预估失败：%v", query, err)
		}
		total += count
	}
	return total, len(items), truncated, ""
}

func (a *App) countExportQuery(query string) (int, error) {
	ctx := a.ctx
	if ctx == nil {
		ctx = context.Background()
	}
	if a.exportQueryCount != nil {
		return a.exportQueryCount(ctx, query)
	}
	if a.store == nil {
		return 0, fmt.Errorf("数据库未初始化")
	}
	acc, err := a.PickAccount()
	if err != nil {
		return 0, err
	}
	cfg, err := a.store.GetKeyConfig()
	if err != nil {
		return 0, fmt.Errorf("读取配置失败: %w", err)
	}
	opts := []fofa.Option{fofa.WithRetryCount(3)}
	if strings.TrimSpace(cfg.BaseURL) != "" {
		opts = append(opts, fofa.WithBaseURL(cfg.BaseURL))
	}
	if strings.TrimSpace(cfg.Proxy) != "" {
		opts = append(opts, fofa.WithProxy(cfg.Proxy))
	}
	client := fofa.NewClient(acc.Email, acc.Key, opts...)
	ctx, cancel := context.WithTimeout(ctx, 30*time.Second)
	defer cancel()
	return client.Count(ctx, query)
}

func normalizeExportItem(inputType string, raw string) (string, bool) {
	v := strings.TrimSpace(raw)
	if v == "" {
		return "", false
	}
	switch inputType {
	case model.ExportInputSyntax:
		return v, true
	case model.ExportInputIP:
		return v, ipv4Pattern.MatchString(v)
	case model.ExportInputHost:
		return strings.ToLower(v), hostPattern.MatchString(v)
	case model.ExportInputDomain:
		v = strings.ToLower(v)
		return v, domainPattern.MatchString(v)
	default:
		return "", false
	}
}

func defaultExportTaskName(source, inputType, fileName string) string {
	prefix := map[string]string{
		model.ExportInputSyntax: "query-export",
		model.ExportInputIP:     "ip-export",
		model.ExportInputHost:   "host-export",
		model.ExportInputDomain: "domain-export",
	}[inputType]
	if prefix == "" {
		prefix = "export-task"
	}
	if source == model.ExportSourceFile && strings.TrimSpace(fileName) != "" {
		return fmt.Sprintf("%s_%s", fileName, prefix)
	}
	return prefix
}
