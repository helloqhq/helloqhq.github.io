import { useState } from "react";
import CryptoJS from "crypto-js";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Field,
  Input,
  Textarea,
} from "../components/ui";
import { useToast } from "../components/toast";
import { copyText } from "../lib/tool-utils";

export function CryptoTools({ tool, language }) {
  const toast = useToast();
  const [input, setInput] = useState("online-toolbox");
  const [secret, setSecret] = useState("change-me");
  const [output, setOutput] = useState("");
  const t = (zh, en) => (language === "en" ? en : zh);

  function clearAll() {
    setInput("");
    setOutput("");
  }

  function run(mode) {
    try {
      if (tool.id === "hash") {
        const result = {
          MD5: CryptoJS.MD5(input).toString(),
          SHA1: CryptoJS.SHA1(input).toString(),
          SHA256: CryptoJS.SHA256(input).toString(),
          SHA512: CryptoJS.SHA512(input).toString(),
        };
        setOutput(JSON.stringify(result, null, 2));
      }
      if (tool.id === "md5") {
        setOutput(CryptoJS.MD5(input).toString());
      }
      if (tool.id === "aes-des") {
        if (mode === "aes-encrypt") {
          setOutput(CryptoJS.AES.encrypt(input, secret).toString());
        }
        if (mode === "aes-decrypt") {
          setOutput(CryptoJS.AES.decrypt(input, secret).toString(CryptoJS.enc.Utf8));
        }
        if (mode === "des-encrypt") {
          setOutput(CryptoJS.TripleDES.encrypt(input, secret).toString());
        }
        if (mode === "des-decrypt") {
          setOutput(CryptoJS.TripleDES.decrypt(input, secret).toString(CryptoJS.enc.Utf8));
        }
      }
      toast(t("处理成功", "Completed"), "success");
    } catch (error) {
      toast(error.message || t("处理失败", "Action failed"), "error");
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{tool.name[language]}</CardTitle>
        <CardDescription>
          {t(
            "用于快速生成摘要或完成对称加解密。请勿将演示输出直接用于生产密钥管理。",
            "Generate hashes or run symmetric encryption quickly. Do not treat demo output as production-grade key management.",
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="tool-seo">
        <Field label={t("输入文本", "Input text")}>
          <Textarea mono size="lg" value={input} onChange={(event) => setInput(event.target.value)} />
        </Field>
        {tool.id === "aes-des" ? (
          <Field label={t("密钥", "Secret key")} hint={t("演示用途的对称密钥，请勿直接用于生产环境。", "A demo symmetric key for local testing only, not production use.")}>
            <Input mono value={secret} onChange={(event) => setSecret(event.target.value)} />
          </Field>
        ) : null}
        <div className="button-row">
          {tool.id === "hash" ? <Button onClick={() => run("hash")}>{t("生成摘要", "Generate hashes")}</Button> : null}
          {tool.id === "md5" ? <Button onClick={() => run("md5")}>{t("生成 MD5", "Generate MD5")}</Button> : null}
          {tool.id === "aes-des" ? (
            <>
              <Button onClick={() => run("aes-encrypt")}>AES {t("加密", "Encrypt")}</Button>
              <Button variant="outline" onClick={() => run("aes-decrypt")}>
                AES {t("解密", "Decrypt")}
              </Button>
              <Button variant="secondary" onClick={() => run("des-encrypt")}>
                3DES {t("加密", "Encrypt")}
              </Button>
              <Button variant="outline" onClick={() => run("des-decrypt")}>
                3DES {t("解密", "Decrypt")}
              </Button>
            </>
          ) : null}
          <Button variant="outline" onClick={clearAll}>
            {t("清空", "Clear")}
          </Button>
          {output ? (
            <Button
              variant="outline"
              onClick={() =>
                copyText(output)
                  .then(() => toast(t("已复制", "Copied"), "success"))
                  .catch(() => toast(t("复制失败", "Copy failed"), "error"))
              }
            >
              {t("复制结果", "Copy result")}
            </Button>
          ) : null}
        </div>
        {tool.id === "hash" ? (
          <div className="subtle-note">
            {t(
              "哈希结果适合做快速校验和比对，不代表完整的安全方案。",
              "Hash output is useful for quick verification and comparisons, not a complete security strategy.",
            )}
          </div>
        ) : null}
        <Field label={t("输出结果", "Output")}>
          <Textarea mono size="lg" value={output} readOnly placeholder={t("等待处理结果", "Waiting for output")} />
        </Field>
      </CardContent>
    </Card>
  );
}
