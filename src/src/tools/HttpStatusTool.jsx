import { useMemo, useState } from "react";
import { ClipboardCopy } from "lucide-react";
import { Badge, Button, Card, CardContent, Field, Input, Select } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText } from "../lib/tool-utils";
import { HTTP_STATUS_GROUPS, filterStatusCodes, groupStatusCodes } from "../lib/http-status";
import "./local-tools.css";
import "./http-status.css";

export function HttpStatusTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const english = language === "en";
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [groupId, setGroupId] = useState("");
  const [includeNonStandard, setIncludeNonStandard] = useState(true);

  const sections = useMemo(
    () => groupStatusCodes(filterStatusCodes({ query, groupId, includeNonStandard })),
    [query, groupId, includeNonStandard],
  );
  const total = sections.reduce((sum, section) => sum + section.items.length, 0);

  async function copy(entry) {
    try {
      await copyText(`${entry.code} ${entry.name} ${entry.zh}`);
      toast(t(`已复制 ${entry.code}`, `${entry.code} copied`), "success");
    } catch {
      toast(t("复制失败，请手动复制。", "Copy failed. Please copy manually."), "error");
    }
  }

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="http-status__filters">
          <Field
            label={t("搜索状态码、名称或说明", "Search code, name or description")}
            hint={t("多个关键词用空格分隔", "Separate keywords with spaces")}
            htmlFor="http-status-search"
          >
            <Input
              id="http-status-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("例如 404、Not Found、未找到", "e.g. 404, Not Found")}
            />
          </Field>
          <Field label={t("分类", "Category")} htmlFor="http-status-group">
            <Select
              id="http-status-group"
              value={groupId}
              onChange={(event) => setGroupId(event.target.value)}
            >
              <option value="">{t("全部分类", "All categories")}</option>
              {HTTP_STATUS_GROUPS.map((group) => (
                <option key={group.id} value={group.id}>
                  {language === "en" ? group.en : group.zh}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div className="button-row">
          <label className="http-status__checkbox">
            <input
              type="checkbox"
              checked={includeNonStandard}
              onChange={(event) => setIncludeNonStandard(event.target.checked)}
            />
            {t("包含非标准状态码", "Include non-standard codes")}
          </label>
          <span className="local-tool__note" role="status">
            {t(`共 ${total} 条`, `${total} codes`)}
          </span>
          {query || groupId ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setQuery("");
                setGroupId("");
              }}
            >
              {t("重置筛选", "Reset filters")}
            </Button>
          ) : null}
        </div>

        {sections.length === 0 ? (
          <p className="local-tool__note">{t("没有匹配的状态码。", "No matching status codes.")}</p>
        ) : null}

        {sections.map(({ group, items }) => (
          <section key={group.id} className="local-tool__section">
            <h2>{language === "en" ? group.en : group.zh}</h2>
            <p className="local-tool__note">{language === "en" ? group.enNote : group.zhNote}</p>
            <div className="local-tool__table-scroll">
              <table className="local-tool__table http-status__table">
                <thead>
                  <tr>
                    <th>{t("状态码", "Code")}</th>
                    <th>{t("名称", "Name")}</th>
                    <th>{t("说明", "Description")}</th>
                    <th aria-label={t("复制", "Copy")} />
                  </tr>
                </thead>
                <tbody>
                  {items.map((entry) => (
                    <tr key={entry.code}>
                      <td>
                        <code className="http-status__code">{entry.code}</code>
                      </td>
                      <td>
                        <span className="http-status__name">{entry.name}</span>
                        <span className="http-status__zh">{entry.zh}</span>
                        {entry.standard ? null : (
                          <Badge tone="warning">
                            {t("非标准", "Non-standard")}
                            {entry.source ? ` · ${english ? entry.sourceEn ?? entry.source : entry.source}` : ""}
                          </Badge>
                        )}
                      </td>
                      <td>{language === "en" ? entry.enDesc : entry.zhDesc}</td>
                      <td>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => copy(entry)}
                          aria-label={t(`复制 ${entry.code}`, `Copy ${entry.code}`)}
                        >
                          <ClipboardCopy size={15} />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ))}

        <p className="local-tool__note">
          {t(
            "标准状态码依据 RFC 9110 等规范整理；标注“非标准”的状态码由 Nginx、Cloudflare、Laravel 等实现自定义，含义以对应实现为准。",
            "Standard codes follow RFC 9110 and related specifications. Codes marked non-standard are defined by implementations such as Nginx, Cloudflare or Laravel.",
          )}
        </p>
      </CardContent>
    </Card>
  );
}
