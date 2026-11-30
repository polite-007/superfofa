package app

import (
	"fmt"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"

	"myproject/internal/logger"
)

// OpenExportInFileManager 在系统文件管理器中定位导出文件：
// macOS 使用 Finder 选中文件，Windows 使用资源管理器选中文件。
func (a *App) OpenExportInFileManager(path string) error {
	filePath, err := a.exportOutputFile(path)
	if err != nil {
		return err
	}
	if err := revealInFileManager(filePath); err != nil {
		logger.For("export").Error("reveal export file failed", "path", filePath, "error", err)
		return fmt.Errorf("打开所在文件夹失败: %w", err)
	}
	logger.For("export").Info("export file revealed", "path", filePath)
	return nil
}

// OpenExportFile 使用系统默认程序打开导出文件（如 Excel、WPS、Numbers）。
func (a *App) OpenExportFile(path string) error {
	filePath, err := a.exportOutputFile(path)
	if err != nil {
		return err
	}
	if err := openWithDefaultApp(filePath); err != nil {
		logger.For("export").Error("open export file failed", "path", filePath, "error", err)
		return fmt.Errorf("打开文件失败: %w", err)
	}
	logger.For("export").Info("export file opened", "path", filePath)
	return nil
}

// exportOutputFile 校验并返回导出目录内的文件绝对路径，避免前端传入任意路径。
func (a *App) exportOutputFile(rawPath string) (string, error) {
	trimmed := strings.TrimSpace(rawPath)
	if trimmed == "" {
		return "", fmt.Errorf("文件路径为空")
	}
	if strings.TrimSpace(a.exportOutputDir) == "" {
		return "", fmt.Errorf("导出目录未初始化")
	}
	outputDir, err := filepath.Abs(a.exportOutputDir)
	if err != nil {
		return "", fmt.Errorf("解析导出目录失败: %w", err)
	}
	filePath, err := filepath.Abs(filepath.Clean(trimmed))
	if err != nil {
		return "", fmt.Errorf("解析文件路径失败: %w", err)
	}
	rel, err := filepath.Rel(outputDir, filePath)
	if err != nil || rel == ".." || strings.HasPrefix(rel, ".."+string(os.PathSeparator)) || filepath.IsAbs(rel) {
		return "", fmt.Errorf("只能打开导出目录中的文件")
	}
	info, err := os.Stat(filePath)
	if err != nil {
		if os.IsNotExist(err) {
			return "", fmt.Errorf("文件不存在，可能已被移动或删除")
		}
		return "", fmt.Errorf("读取文件失败: %w", err)
	}
	if info.IsDir() {
		return "", fmt.Errorf("目标不是文件")
	}
	return filePath, nil
}

func revealInFileManager(path string) error {
	switch runtime.GOOS {
	case "darwin":
		return exec.Command("open", "-R", path).Run()
	case "windows":
		// explorer /select 在成功时也可能返回退出码 1，因此只等待启动，不校验退出码。
		cmd := exec.Command("explorer.exe", "/select,"+path)
		if err := cmd.Start(); err != nil {
			return err
		}
		return cmd.Process.Release()
	default:
		if err := showWithDBusFileManager(path); err == nil {
			return nil
		}
		return exec.Command("xdg-open", filepath.Dir(path)).Run()
	}
}

func openWithDefaultApp(path string) error {
	switch runtime.GOOS {
	case "darwin":
		return exec.Command("open", path).Run()
	case "windows":
		// 走 ShellExecute 的默认关联，避免 cmd start 对文件名特殊字符的解析问题。
		return exec.Command("rundll32.exe", "url.dll,FileProtocolHandler", path).Run()
	default:
		return exec.Command("xdg-open", path).Run()
	}
}

// showWithDBusFileManager 通过 freedesktop FileManager1 接口在 Nautilus/Dolphin 等
// 支持该接口的文件管理器中选中文件。
func showWithDBusFileManager(path string) error {
	dbusSend, err := exec.LookPath("dbus-send")
	if err != nil {
		return err
	}
	uri := (&url.URL{Scheme: "file", Path: filepath.ToSlash(path)}).String()
	return exec.Command(
		dbusSend,
		"--session",
		"--type=method_call",
		"--dest=org.freedesktop.FileManager1",
		"/org/freedesktop/FileManager1",
		"org.freedesktop.FileManager1.ShowItems",
		"array:string:"+uri,
		"string:",
	).Run()
}
