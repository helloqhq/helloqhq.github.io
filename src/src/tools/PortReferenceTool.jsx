import { useMemo, useState } from "react";
import { ClipboardCopy } from "lucide-react";
import { Badge, Button, Card, CardContent, Field, Input, Select } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText } from "../lib/tool-utils";
import {
  PORT_PROTOCOLS,
  filterPorts,
  portCopyText,
  sortPorts,
} from "../lib/port-reference";
import "./local-tools.css";
import "./port-reference.css";

export function PortReferenceTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [protocol, setProtocol] = useState("");

  const entries = useMemo(
    () => sortPorts(filterPorts({ query, protocol })),
    [query, protocol],
  );

  async function copy(entry) {
    try {
      await copyText(portCopyText(entry));
      toast(t(`已复制 ${entry.port}`, `${entry.port} copied`), "success");
    } catch {
      toast(t("复制失败，请手动复制。", "Copy failed. Please copy manually."), "error");
    }
  }

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="port-reference__filters">
          <Field
            label={t("搜索端口号、协议、服务名或说明", "Search port, protocol, service or description")}
            hint={t("多个关键词用空格分隔", "Separate keywords with spaces")}
            htmlFor="port-reference-search"
          >
            <Input
              id="port-reference-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("例如 443、SSH、数据库", "e.g. 443, SSH, database")}
            />
          </Field>
          <Field label={t("协议", "Protocol")} htmlFor="port-reference-protocol">
            <Select
              id="port-reference-protocol"
              value={protocol}
              onChange={(event) => setProtocol(event.target.value)}
            >
              <option value="">{t("全部协议", "All protocols")}</option>
              {PORT_PROTOCOLS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div className="button-row">
          <span className="local-tool__note" role="status">
            {t(`共 ${entries.length} 条`, `${entries.length} ports`)}
          </span>
          {protocol ? (
            <span className="local-tool__note">
              {t("TCP+UDP 的条目会同时出现在 TCP 与 UDP 中", "TCP+UDP entries also appear under TCP and UDP")}
            </span>
          ) : null}
          {query || protocol ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setQuery("");
                setProtocol("");
              }}
            >
              {t("重置筛选", "Reset filters")}
            </Button>
          ) : null}
        </div>

        {entries.length === 0 ? (
          <p className="local-tool__note">{t("没有匹配的端口。", "No matching ports.")}</p>
        ) : null}

        {entries.length ? (
          <div className="local-tool__table-scroll">
            <table className="local-tool__table port-reference__table">
              <thead>
                <tr>
                  <th>{t("端口", "Port")}</th>
                  <th>{t("协议", "Protocol")}</th>
                  <th>{t("服务", "Service")}</th>
                  <th>{t("说明", "Description")}</th>
                  <th aria-label={t("复制", "Copy")} />
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={`${entry.port}-${entry.protocol}`}>
                    <td>
                      <code className="port-reference__port">{entry.port}</code>
                    </td>
                    <td>
                      <Badge>{entry.protocol}</Badge>
                    </td>
                    <td>
                      <span className="port-reference__service">{entry.service}</span>
                      <span className="port-reference__zh">{entry.zh}</span>
                    </td>
                    <td>{language === "en" ? entry.enDesc : entry.zhDesc}</td>
                    <td>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => copy(entry)}
                        aria-label={t(`复制端口 ${entry.port}`, `Copy port ${entry.port}`)}
                      >
                        <ClipboardCopy size={15} />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}

        <p className="local-tool__note">
          {t(
            "端口为 IANA 常见默认分配，实际服务可自定义端口；本工具只做查询，不做端口扫描或连通性检测。",
            "Ports follow common IANA default assignments; services can be configured on other ports. This tool only looks up entries and never scans ports or tests connectivity.",
          )}
        </p>
      </CardContent>
    </Card>
  );
}
