import { useRef, useState } from "react";
import { Copy, FileUp, Magnet, Sparkles, Trash2 } from "lucide-react";
import { Badge, Button, Card, CardContent, StatGrid } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText } from "../lib/tool-utils";
import {
  createSampleTorrentBytes,
  parseTorrentBytes,
} from "../lib/torrent-magnet";
import "./local-tools.css";
import "./bejson-batch8.css";

export function TorrentToMagnetTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();
  const fileInputRef = useRef(null);

  const [results, setResults] = useState([]);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState("");
  const [includeTrackers, setIncludeTrackers] = useState(true);

  async function processFiles(fileList) {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;
    setError("");
    const parsedList = [];
    const errors = [];

    for (const file of files) {
      try {
        const buf = await file.arrayBuffer();
        const parsed = parseTorrentBytes(new Uint8Array(buf));
        parsedList.push({ filename: file.name, ...parsed });
      } catch (err) {
        errors.push(`${file.name}: ${err.message}`);
      }
    }

    if (parsedList.length > 0) {
      setResults((prev) => [...parsedList, ...prev]);
      toast(t(`已解析 ${parsedList.length} 个种子文件`, `Parsed ${parsedList.length} torrent file(s)`), "success");
    }
    if (errors.length > 0) {
      setError(t(`部分文件解析失败（请确认为标准 .torrent 文件）：${errors.join("；")}`, `Failed to parse: ${errors.join("; ")}`));
    }
  }

  function loadDemo() {
    setError("");
    const demo = parseTorrentBytes(createSampleTorrentBytes());
    setResults([{ filename: "demo-linux-iso.torrent", ...demo }]);
    toast(t("已加载示例种子文件", "Loaded sample torrent"), "success");
  }

  async function handleCopy(text, label) {
    try {
      await copyText(text);
      toast(t(`已复制 ${label}`, `Copied ${label}`), "success");
    } catch {
      toast(t("复制失败", "Copy failed"), "error");
    }
  }

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div
          className={`local-tool__drop ${dragActive ? "local-tool__drop--active" : ""}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            processFiles(e.dataTransfer.files);
          }}
        >
          <FileUp size={28} />
          <div>
            <strong>{t("拖拽或选择本地 .torrent 种子文件（支持批量）", "Drop or select local .torrent file(s)")}</strong>
            <p className="local-tool__note" style={{ marginTop: 4 }}>
              {t("完全在浏览器本地解码 Bencode 并计算 SHA-1 / SHA-256 InfoHash，文件不会上传到任何服务器。", "Decoded locally in your browser via Bencode & SHA-1/SHA-256. Files never leave your device.")}
            </p>
          </div>
          <div className="b8-actions">
            <Button onClick={() => fileInputRef.current?.click()}>
              <FileUp size={15} />
              {t("选择 .torrent 文件", "Choose .torrent File(s)")}
            </Button>
            <Button variant="secondary" onClick={loadDemo}>
              <Sparkles size={15} />
              {t("加载示例种子", "Load Demo Torrent")}
            </Button>
            {results.length > 0 && (
              <Button variant="ghost" onClick={() => setResults([])}>
                <Trash2 size={15} />
                {t("清空列表", "Clear")}
              </Button>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".torrent,application/x-bittorrent"
            multiple
            style={{ display: "none" }}
            onChange={(e) => {
              processFiles(e.target.files);
              e.target.value = "";
            }}
          />
        </div>

        <div className="b8-checkbox-row">
          <label className="b8-checkbox">
            <input
              type="checkbox"
              checked={includeTrackers}
              onChange={(e) => setIncludeTrackers(e.target.checked)}
            />
            {t("磁力链附带文件名 (dn) 与 Tracker 列表 (tr)", "Include display name (dn) & trackers (tr)")}
          </label>
          {results.length > 1 && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                handleCopy(
                  results.map((r) => (includeTrackers ? r.magnetFull : r.magnetShort)).join("\n"),
                  t("全部磁力链", "all magnet links"),
                )
              }
            >
              <Copy size={14} />
              {t("一键复制全部磁力链", "Copy All Magnet Links")}
            </Button>
          )}
        </div>

        {error && <p className="local-tool__error">{error}</p>}

        {results.map((item, idx) => {
          const activeMagnet = includeTrackers ? item.magnetFull : item.magnetShort;
          return (
            <div className="b8-panel" key={`${item.infoHashHex}-${idx}`}>
              <div className="b8-panel__head">
                <div className="b8-actions">
                  <Magnet size={16} />
                  <h3>{item.name}</h3>
                  <Badge>{item.version}</Badge>
                  {item.isPrivate && <Badge tone="warning">{t("私有 PT 种子", "Private Torrent")}</Badge>}
                </div>
                <div className="b8-actions">
                  <Button size="sm" onClick={() => handleCopy(activeMagnet, t("磁力链接", "Magnet URI"))}>
                    <Copy size={14} />
                    {t("复制磁力链", "Copy Magnet")}
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => handleCopy(item.magnetShort, t("纯净磁力链", "Short Magnet"))}>
                    {t("复制纯净版", "Copy Short")}
                  </Button>
                </div>
              </div>

              <pre className="b8-code-box">{activeMagnet}</pre>

              <StatGrid
                compact
                items={[
                  { label: "InfoHash (Hex)", value: item.infoHashHex },
                  { label: "InfoHash (Base32)", value: item.infoHashBase32 },
                  { label: t("总大小 / 文件数", "Total Size / Files"), value: `${item.totalSizeText} (${item.files.length})` },
                  { label: t("分块大小 / 块数", "Piece Size / Count"), value: `${item.pieceLengthText} × ${item.pieceCount}` },
                ]}
              />

              {(item.createdBy || item.creationDate || item.comment) && (
                <p className="local-tool__note">
                  {item.createdBy ? `${t("制作软件", "Created By")}: ${item.createdBy} · ` : ""}
                  {item.creationDate ? `${t("创建时间", "Created")}: ${item.creationDate.slice(0, 19).replace("T", " ")} UTC · ` : ""}
                  {item.comment ? `${t("备注", "Comment")}: ${item.comment}` : ""}
                </p>
              )}

              {item.trackers.length > 0 && (
                <details>
                  <summary style={{ cursor: "pointer", fontSize: "0.84rem", fontWeight: 500 }}>
                    {t(`Tracker 服务器列表 (${item.trackers.length})`, `Trackers (${item.trackers.length})`)}
                  </summary>
                  <pre className="b8-code-box" style={{ marginTop: 8 }}>{item.trackers.join("\n")}</pre>
                </details>
              )}

              <details open={item.files.length <= 10}>
                <summary style={{ cursor: "pointer", fontSize: "0.84rem", fontWeight: 500 }}>
                  {t(`包含文件清单 (${item.files.length})`, `File List (${item.files.length})`)}
                </summary>
                <div className="local-tool__table-scroll" style={{ marginTop: 8 }}>
                  <table className="local-tool__table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>{t("文件路径", "Path")}</th>
                        <th>{t("大小", "Size")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {item.files.slice(0, 200).map((f, fIdx) => (
                        <tr key={`${f.path}-${fIdx}`}>
                          <td>{fIdx + 1}</td>
                          <td><code>{f.path}</code></td>
                          <td>{f.sizeText}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
