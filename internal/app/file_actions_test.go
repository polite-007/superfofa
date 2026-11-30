package app

import (
	"os"
	"path/filepath"
	"testing"
)

func TestExportOutputFileAcceptsFileInOutputDir(t *testing.T) {
	outputDir := t.TempDir()
	a := NewApp()
	a.exportOutputDir = outputDir
	target := filepath.Join(outputDir, "demo.xlsx")
	if err := os.WriteFile(target, []byte("x"), 0o600); err != nil {
		t.Fatal(err)
	}

	got, err := a.exportOutputFile(target)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if got != target {
		t.Fatalf("unexpected path: %s", got)
	}
}

func TestExportOutputFileRejectsOutsideOutputDir(t *testing.T) {
	outputDir := t.TempDir()
	otherDir := t.TempDir()
	a := NewApp()
	a.exportOutputDir = outputDir
	target := filepath.Join(otherDir, "secret.txt")
	if err := os.WriteFile(target, []byte("x"), 0o600); err != nil {
		t.Fatal(err)
	}

	if _, err := a.exportOutputFile(target); err == nil {
		t.Fatal("expected error for path outside output dir")
	}
	if _, err := a.exportOutputFile(filepath.Join(outputDir, "..", "escape.xlsx")); err == nil {
		t.Fatal("expected error for parent traversal")
	}
}

func TestExportOutputFileRejectsMissingFile(t *testing.T) {
	outputDir := t.TempDir()
	a := NewApp()
	a.exportOutputDir = outputDir

	if _, err := a.exportOutputFile(filepath.Join(outputDir, "missing.xlsx")); err == nil {
		t.Fatal("expected error for missing file")
	}
	if _, err := a.exportOutputFile(""); err == nil {
		t.Fatal("expected error for empty path")
	}
}
