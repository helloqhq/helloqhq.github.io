import { useState } from "react";
import { ArrowRightLeft, Copy, Eraser, FlaskConical } from "lucide-react";
import { Button, Card, CardContent, Field, Select, StatGrid, Textarea } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText } from "../lib/tool-utils";
import { parseHexString } from "../lib/hex-codec";
import {
  decodeBase58,
  decodeBase58Check,
  decodeBase62BigInt,
  decodeBase62Bytes,
  encodeBase58,
  encodeBase58Check,
  encodeBase62BigInt,
  encodeBase62Bytes,
} from "../lib/base58-codec";
import "./local-tools.css";

export function Base58CodecTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();

  const [scheme, setScheme] = useState("base58");
  const [alphabet, setAlphabet] = useState("bitcoin");
  const [inputMode, setInputMode] = useState("utf8");
  const [input, setInput] = useState("Hello UTool 2026!");
  const [output, setOutput] = useState("");
  const [meta, setMeta] = useState("");
  const [error, setError] = useState("");

  function bytesToDisplay(bytes) {
    if (inputMode === "hex") {
      return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(" ");
    }
    return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
  }

  function inputToBytes() {
    if (inputMode === "hex") {
      return parseHexString(input);
    }
    if (!input) {
      throw new Error(t("请输入内容。", "Please enter content."));
    }
    return new TextEncoder().encode(input);
  }

  async function encode() {
    try {
      setError("");
      if (scheme === "base62-int") {
        const res = encodeBase62BigInt(input);
        setOutput(res);
        setMeta(t("大整数 → Base62 短编码", "BigInt → Base62"));
        toast(t("编码成功", "Encoded"), "success");
        return;
      }

      const bytes = inputToBytes();
      let res = "";
      if (scheme === "base58") {
        res = encodeBase58(bytes, alphabet);
      } else if (scheme === "base58check") {
        res = await encodeBase58Check(bytes, alphabet);
      } else {
        res = encodeBase62Bytes(bytes);
      }
      setOutput(res);
      setMeta(t(`输入 ${bytes.length} 字节 → 输出 ${res.length} 字符`, `${bytes.length} bytes → ${res.length} chars`));
      toast(t("编码成功", "Encoded"), "success");
    } catch (err) {
      setError(err.message);
      toast(err.message, "error");
    }
  }

  async function decode() {
    try {
      setError("");
      if (scheme === "base62-int") {
        const res = decodeBase62BigInt(input);
        setOutput(res);
        setMeta(t("Base62 → 十进制大整数", "Base62 → Decimal BigInt"));
        toast(t("解码成功", "Decoded"), "success");
        return;
      }

      let bytes;
      if (scheme === "base58") {
        bytes = decodeBase58(input, alphabet);
      } else if (scheme === "base58check") {
        bytes = await decodeBase58Check(input, alphabet);
      } else {
        bytes = decodeBase62Bytes(input);
      }
      setOutput(bytesToDisplay(bytes));
      setMeta(t(`校验并解码 ${bytes.length} 字节`, `Decoded ${bytes.length} bytes`));
      toast(t("解码成功", "Decoded"), "success");
    } catch (err) {
      setError(err.message);
      toast(err.message, "error");
    }
  }

  function loadExample() {
    setError("");
    setOutput("");
    if (scheme === "base62-int") {
      setInput("18446744073709551615");
    } else if (inputMode === "hex") {
      setInput("00 01 09 66 77 60 06 95 3d 55 67 43 9e 5e 39 f8 6a 0d 27 3b ee");
    } else {
      setInput("Hello UTool 2026!");
    }
  }

  return (
    <Card className="workspace-card--compact">
      <CardContent className="local-tool__content">
        <div className="local-tool__controls">
          <Field label={t("编码方案", "Scheme")}>
            <Select
              value={scheme}
              onChange={(e) => {
                setScheme(e.target.value);
                setOutput("");
                setError("");
              }}
            >
              <option value="base58">Base58</option>
              <option value="base58check">Base58Check (Double SHA-256)</option>
              <option value="base62-bytes">{t("Base62 (文本/字节流)", "Base62 (Bytes / Text)")}</option>
              <option value="base62-int">{t("Base62 (十进制大整数/雪花ID)", "Base62 (BigInt / Snowflake ID)")}</option>
            </Select>
          </Field>

          {scheme.startsWith("base58") ? (
            <Field label={t("字母表", "Alphabet")}>
              <Select value={alphabet} onChange={(e) => setAlphabet(e.target.value)}>
                <option value="bitcoin">Bitcoin / IPFS (123...xyz)</option>
                <option value="flickr">Flickr (123...XYZ)</option>
              </Select>
            </Field>
          ) : null}

          {scheme !== "base62-int" ? (
            <Field label={t("原始数据格式", "Raw data format")}>
              <Select value={inputMode} onChange={(e) => setInputMode(e.target.value)}>
                <option value="utf8">UTF-8 {t("文本", "Text")}</option>
                <option value="hex">Hex {t("十六进制字节", "Hex bytes")}</option>
              </Select>
            </Field>
          ) : null}
        </div>

        <div className="button-row">
          <Button onClick={encode}>{t("编码", "Encode")}</Button>
          <Button variant="secondary" onClick={decode}>{t("解码", "Decode")}</Button>
          <Button
            variant="outline"
            disabled={!output}
            onClick={() => {
              setInput(output);
              setOutput("");
              setError("");
            }}
          >
            <ArrowRightLeft size={15} />
            {t("交换输入输出", "Swap")}
          </Button>
          <Button variant="outline" onClick={loadExample}>
            <FlaskConical size={15} />
            {t("示例", "Example")}
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setInput("");
              setOutput("");
              setMeta("");
              setError("");
            }}
          >
            <Eraser size={15} />
            {t("清空", "Clear")}
          </Button>
        </div>

        {error ? <p role="status" className="local-tool__error">{error}</p> : null}
        {meta && !error ? (
          <StatGrid
            compact
            items={[
              { label: t("模式", "Mode"), value: scheme.toUpperCase() },
              { label: t("摘要", "Summary"), value: meta },
            ]}
          />
        ) : null}

        <div className="local-tool__editors">
          <Field label={t("输入内容", "Input")} htmlFor="base58-input">
            <Textarea
              id="base58-input"
              mono
              className="local-tool__code"
              spellCheck={false}
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
          </Field>
          <Field label={t("输出结果（只读）", "Output (read only)")} htmlFor="base58-output">
            <Textarea
              id="base58-output"
              mono
              readOnly
              className="local-tool__code"
              spellCheck={false}
              value={output}
              placeholder={t("编码或解码结果将显示在这里…", "Result appears here…")}
            />
          </Field>
        </div>

        {output ? (
          <div className="button-row">
            <Button
              variant="secondary"
              onClick={() =>
                copyText(output)
                  .then(() => toast(t("已复制结果", "Copied"), "success"))
                  .catch(() => toast(t("复制失败", "Copy failed"), "error"))
              }
            >
              <Copy size={15} />
              {t("复制结果", "Copy result")}
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
