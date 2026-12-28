package app

import (
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"testing/synctest"
)

func TestUpdateChecksumSources(t *testing.T) {
	const hash = "5e8ea9f860489ac78bf9d6f17456f43108b4dce68efdf139e8f22121f8cd1068"
	name := currentAssetName()
	manifest := hash + "  other.zip\r\n" + strings.ToUpper(hash) + " *" + name + "\r\n"
	bad := strings.Repeat("z", 64)
	cases := []struct {
		name, digest, body, wantHash, wantReason string
	}{
		{"GitHub SHA256", "sha256:" + strings.ToUpper(hash), "skip", hash, ""},
		{"GitHub SHA256 without manifest", "sha256:" + hash, "", hash, ""},
		{"legacy manifest", "", manifest, hash, ""},
		{"invalid digest falls back to manifest", "sha256:" + bad, manifest, hash, ""},
		{"unsupported digest", "sha512:" + hash, "", "", manualReasonNoHash},
		{"missing checksum", "", "", "", manualReasonNoHash},
		{"failed request", "", "unavailable", "", manualReasonHashDownload},
		{"other platform", "", hash + "  wrong.zip", "", manualReasonHashEntry},
		{"invalid hex", "", bad + "  " + name, "", manualReasonHashEntry},
		{"malformed entry", "", hash + "  wrong.zip  " + name, "", manualReasonHashEntry},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			assets := []releaseAsset{
				{Name: "other.zip", BrowserDownloadURL: "https://example.invalid/other.zip", Digest: "sha256:" + strings.Repeat("1", 64)},
				{Name: name, BrowserDownloadURL: "https://example.invalid/" + name, Digest: tc.digest},
			}
			if tc.body != "" {
				server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
					switch tc.body {
					case "skip":
						t.Error("valid GitHub digest should not require a second request")
					case "unavailable":
						w.WriteHeader(http.StatusBadGateway)
					default:
						io.WriteString(w, tc.body)
					}
				}))
				defer server.Close()
				assets = append(assets, releaseAsset{Name: checksumAssetName, BrowserDownloadURL: server.URL})
			}
			info := UpdateInfo{AssetName: name}
			NewApp().applyAutoInstallPrecheck(&info, assets)
			if info.ExpectedSHA256 != tc.wantHash || info.DownloadURL != assets[1].BrowserDownloadURL {
				t.Fatalf("wrong installer or SHA-256: %+v", info)
			}
			// 测试二进制旁可能没有更新组件，成功获取校验值后还需通过本机预检。
			if tc.wantReason != "" && (info.AutoInstallAvailable || info.ManualOnlyReason != tc.wantReason) {
				t.Fatalf("unsafe or misleading precheck: %+v", info)
			}
		})
	}
}

type updateTestTransport func(*http.Request) (*http.Response, error)

func (f updateTestTransport) RoundTrip(req *http.Request) (*http.Response, error) {
	return f(req)
}

func TestCheckUpdateRetriesAndReplacesState(t *testing.T) {
	previous, version := http.DefaultTransport, Version
	t.Cleanup(func() { http.DefaultTransport, Version = previous, version })
	Version = "2.2"
	const hash = "5e8ea9f860489ac78bf9d6f17456f43108b4dce68efdf139e8f22121f8cd1068"
	var digest string
	limited := false
	http.DefaultTransport = updateTestTransport(func(r *http.Request) (*http.Response, error) {
		if r.URL.Host != "api.github.com" {
			t.Fatalf("unexpected request: %s", r.URL.Host)
		}
		if limited {
			h := make(http.Header)
			h.Set("X-RateLimit-Remaining", "0")
			return &http.Response{StatusCode: 403, Header: h, Body: http.NoBody}, nil
		}
		body := fmt.Sprintf(`{"tag_name":"2.3","assets":[{"name":%q,"browser_download_url":"https://example.invalid/app","digest":%q}]}`, currentAssetName(), digest)
		return &http.Response{StatusCode: 200, Body: io.NopCloser(strings.NewReader(body))}, nil
	})
	a := NewApp()
	if info, err := a.CheckUpdate(); err != nil || info.ManualOnlyReason != manualReasonNoHash {
		t.Fatalf("initial check: %+v, %v", info, err)
	}
	digest = "sha256:" + hash
	info, err := a.CheckUpdate()
	state := a.GetUpdateState()
	if err != nil || info.ExpectedSHA256 != hash || state.Phase != UpdatePhaseAvailable || state.Info == nil || state.Info.ExpectedSHA256 != hash {
		t.Fatalf("fresh check: %+v, %+v, %v", info, state, err)
	}
	a.setUpdateState(UpdateState{Phase: UpdatePhaseAvailable, AutoToast: true, Info: &UpdateInfo{}}, true)
	if a.GetUpdateState().Info != state.Info {
		t.Fatal("late startup check replaced the manual result")
	}
	limited = true
	if _, err = a.CheckUpdate(); err == nil || !strings.Contains(err.Error(), "请求次数已达上限") || a.GetUpdateState().Info != nil {
		t.Fatalf("rate limit left a stale update: %+v, %v", a.GetUpdateState(), err)
	}
}

func TestStartUpdateUsesCheckedAssetAndRejectsInvalidDownload(t *testing.T) {
	home := t.TempDir()
	t.Setenv("HOME", home)
	t.Setenv("USERPROFILE", home)
	info := UpdateInfo{
		HasUpdate: true, AutoInstallAvailable: true, LatestVersion: "2.3",
		AssetName: currentAssetName(), DownloadURL: "https://example.invalid/app", ExpectedSHA256: strings.Repeat("1", 64),
	}
	previous := http.DefaultTransport
	t.Cleanup(func() { http.DefaultTransport = previous })
	http.DefaultTransport = updateTestTransport(func(r *http.Request) (*http.Response, error) {
		if r.URL.String() != info.DownloadURL {
			return nil, fmt.Errorf("unexpected second version check: %v", r.URL)
		}
		return &http.Response{StatusCode: 200, Body: io.NopCloser(strings.NewReader("incorrect installer"))}, nil
	})
	a := NewApp()
	a.setUpdateState(UpdateState{Phase: UpdatePhaseAvailable, Info: &info}, false)
	synctest.Test(t, func(t *testing.T) {
		if _, err := a.StartUpdate(); err != nil {
			t.Fatal(err)
		}
	})
	if s := a.GetUpdateState(); s.Phase != UpdatePhaseError || s.Message != "安装包校验失败" || s.Ready != nil {
		t.Fatalf("unexpected update state: %+v", s)
	}
	if _, err := os.Stat(filepath.Join(updateDownloadsDir(), info.AssetName)); !os.IsNotExist(err) {
		t.Fatalf("incorrect installer was not removed: %v", err)
	}
}
