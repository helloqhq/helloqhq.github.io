import { useMemo, useRef, useState } from "react";
import { ArrowRightLeft, Copy, Download, Eraser, FlaskConical, Upload } from "lucide-react";
import { Button, Card, CardContent, Field, Input, Select, Textarea } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText, downloadTextFile, readFileAsText } from "../lib/tool-utils";
import { SQL_ENTITY_LIMITS, sqlToEntity } from "../lib/sql-to-entity";
import "./local-tools.css";
import "./sql-to-entity.css";

const SAMPLE_SQL = `CREATE TABLE \`t_sys_user\` (
  \`id\` bigint(20) unsigned NOT NULL AUTO_INCREMENT COMMENT '主键ID',
  \`username\` varchar(64) NOT NULL COMMENT '登录账号',
  \`email\` varchar(128) DEFAULT NULL COMMENT '电子邮箱',
  \`balance\` decimal(12,2) NOT NULL DEFAULT '0.00' COMMENT '账户余额',
  \`is_active\` tinyint(1) NOT NULL DEFAULT 1 COMMENT '是否启用',
  \`profile_json\` json DEFAULT NULL COMMENT '扩展配置',
  \`created_at\` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (\`id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='系统用户表';`;

const TARGET_EXT = {
  java: "Entity.java",
  go: "entity.go",
  typescript: "entity.ts",
  csharp: "Entity.cs",
  python: "entity.py",
};

export function SqlToEntityTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();
  const fileRef = useRef(null);

  const [sqlInput, setSqlInput] = useState(SAMPLE_SQL);
  const [target, setTarget] = useState("java");
  const [javaStyle, setJavaStyle] = useState("lombok");
  const [packageName, setPackageName] = useState("com.example.entity");
  const [stripPrefix, setStripPrefix] = useState("t_,tbl_");
  const [addSwagger, setAddSwagger] = useState(false);
  const [useLocalDateTime, setUseLocalDateTime] = useState(true);
  const [goGormTag, setGoGormTag] = useState(true);

  const computed = useMemo(() => {
    if (!sqlInput.trim()) {
      return { ok: false, empty: true, code: "", error: "" };
    }
    try {
      const res = sqlToEntity(sqlInput, {
        target,
        javaStyle,
        packageName,
        stripPrefix,
        addSwagger,
        useLocalDateTime,
        goGormTag,
      });
      return { ok: true, empty: false, ...res, error: "" };
    } catch (err) {
      return { ok: false, empty: false, code: "", error: err.message };
    }
  }, [sqlInput, target, javaStyle, packageName, stripPrefix, addSwagger, useLocalDateTime, goGormTag]);

  async function handleCopy() {
    if (!computed.code) return;
    try {
      await copyText(computed.code);
      toast(t("已复制生成代码", "Generated code copied"), "success");
    } catch {
      toast(t("复制失败，请手动选中复制。", "Copy failed. Select and copy manually."), "error");
    }
  }

  async function handleUpload(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const content = await readFileAsText(file);
      if (content.length > SQL_ENTITY_LIMITS.maxLength) {
        throw new Error(
          t(
            `SQL 文件超过 ${SQL_ENTITY_LIMITS.maxLength.toLocaleString("zh-CN")} 字符上限。`,
            `SQL file exceeds ${SQL_ENTITY_LIMITS.maxLength.toLocaleString("en-US")} characters.`,
          ),
        );
      }
      setSqlInput(content);
      toast(t("已载入 SQL 文件", "SQL file loaded"), "success");
    } catch (err) {
      toast(err.message || t("读取文件失败", "Failed to read file"), "error");
    }
  }

  const targets = [
    { id: "java", label: "Java" },
    { id: "go", label: "Go Struct" },
    { id: "typescript", label: "TypeScript" },
    { id: "csharp", label: "C# Class" },
    { id: "python", label: "Python" },
  ];

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="sql-entity__toolbar">
          <div className="sql-entity__tabs" role="tablist" aria-label={t("目标语言", "Target language")}>
            {targets.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={target === item.id}
                className={`sql-entity__tab ${target === item.id ? "sql-entity__tab--active" : ""}`}
                onClick={() => setTarget(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="button-row">
            <Button variant="outline" size="sm" onClick={() => setSqlInput(SAMPLE_SQL)}>
              <FlaskConical size={15} />
              {t("加载示例", "Load example")}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setSqlInput("")}>
              <Eraser size={15} />
              {t("清空", "Clear")}
            </Button>
          </div>
        </div>

        <div className="sql-entity__options">
          <label className="sql-entity__inline-field">
            <span>{t("移除表前缀", "Strip prefix")}</span>
            <Input
              mono
              value={stripPrefix}
              onChange={(e) => setStripPrefix(e.target.value)}
              placeholder="t_,tbl_"
            />
          </label>

          {target === "java" ? (
            <>
              <label className="sql-entity__inline-field">
                <span>{t("Java 风格", "Java style")}</span>
                <Select value={javaStyle} onChange={(e) => setJavaStyle(e.target.value)}>
                  <option value="lombok">Lombok (@Data)</option>
                  <option value="mybatis-plus">MyBatis-Plus</option>
                  <option value="jpa">JPA (@Entity)</option>
                  <option value="pojo">POJO (Getter/Setter)</option>
                </Select>
              </label>
              <label className="sql-entity__inline-field">
                <span>{t("包名", "Package")}</span>
                <Input
                  mono
                  value={packageName}
                  onChange={(e) => setPackageName(e.target.value)}
                  placeholder="com.example.entity"
                />
              </label>
              <label className="sql-entity__checkbox">
                <input
                  type="checkbox"
                  checked={useLocalDateTime}
                  onChange={(e) => setUseLocalDateTime(e.target.checked)}
                />
                <span>{t("使用 java.time", "Use java.time")}</span>
              </label>
              <label className="sql-entity__checkbox">
                <input
                  type="checkbox"
                  checked={addSwagger}
                  onChange={(e) => setAddSwagger(e.target.checked)}
                />
                <span>Swagger @Schema</span>
              </label>
            </>
          ) : null}

          {target === "go" ? (
            <label className="sql-entity__checkbox">
              <input
                type="checkbox"
                checked={goGormTag}
                onChange={(e) => setGoGormTag(e.target.checked)}
              />
              <span>{t("生成 gorm tag", "Include gorm tags")}</span>
            </label>
          ) : null}
        </div>

        <p
          role="status"
          className={
            computed.error ? "local-tool__error" : computed.ok ? "local-tool__success" : "local-tool__note"
          }
        >
          {computed.error
            ? computed.error
            : computed.ok
              ? t(
                  `已解析 ${computed.tableCount} 张表、共 ${computed.columnCount} 个字段，并实时生成 ${target.toUpperCase()} 实体代码。`,
                  `Parsed ${computed.tableCount} table(s) and ${computed.columnCount} column(s) into ${target} code.`,
                )
              : t(
                  "粘贴 MySQL / PostgreSQL / SQLite 的 CREATE TABLE DDL 语句即可实时生成实体类。",
                  "Paste MySQL, PostgreSQL, or SQLite CREATE TABLE DDL to generate entity code.",
                )}
        </p>

        <div className="sql-entity__editors">
          <div className="sql-entity__pane">
            <Field label={t("SQL DDL 建表语句", "SQL CREATE TABLE DDL")} htmlFor="sql-entity-input">
              <Textarea
                id="sql-entity-input"
                mono
                className="sql-entity__code"
                spellCheck={false}
                value={sqlInput}
                onChange={(e) => setSqlInput(e.target.value)}
                placeholder={t("粘贴 CREATE TABLE 语句…", "Paste CREATE TABLE DDL…")}
              />
            </Field>
            <div className="sql-entity__pane-actions">
              <input
                ref={fileRef}
                type="file"
                accept=".sql,.ddl,.txt"
                className="sql-entity__file-input"
                onChange={handleUpload}
              />
              <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
                <Upload size={15} />
                {t("导入 .sql 文件", "Import .sql")}
              </Button>
              <span className="local-tool__note">
                <ArrowRightLeft size={13} style={{ verticalAlign: "middle", marginRight: 4 }} />
                {t("支持多表 DDL 与 COMMENT 注释", "Multi-table DDL & comments supported")}
              </span>
            </div>
          </div>

          <div className="sql-entity__pane">
            <Field label={t("生成实体类代码（只读）", "Generated entity code (read only)")} htmlFor="sql-entity-output">
              <Textarea
                id="sql-entity-output"
                mono
                readOnly
                className="sql-entity__code"
                spellCheck={false}
                value={computed.code}
                placeholder={t("实体类代码将实时显示在这里…", "Generated entity code appears here…")}
              />
            </Field>
            <div className="sql-entity__pane-actions">
              <Button variant="secondary" size="sm" disabled={!computed.code} onClick={handleCopy}>
                <Copy size={15} />
                {t("复制代码", "Copy code")}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={!computed.code}
                onClick={() =>
                  downloadTextFile(
                    TARGET_EXT[target] || "entity.txt",
                    computed.code,
                    "text/plain;charset=utf-8",
                  )
                }
              >
                <Download size={15} />
                {t("下载文件", "Download")}
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
