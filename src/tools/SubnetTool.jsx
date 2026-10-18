import { useState } from "react";
import { Calculator, Copy, FlaskConical } from "lucide-react";
import {
  Button,
  Card,
  CardContent,
  Field,
  Input,
  StatGrid,
} from "../components/ui";
import { useToast } from "../components/toast";
import { copyText } from "../lib/tool-utils";
import { calculateSubnet, subnetError } from "../lib/subnet.js";
import "./local-tools.css";
import "./batch-four-tools.css";

export function SubnetTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();
  const [address, setAddress] = useState("");
  const [mask, setMask] = useState("24");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  function reset() {
    setResult(null);
    setError("");
  }
  function calculate(event) {
    event.preventDefault();
    reset();
    try {
      setResult(calculateSubnet(address, mask));
    } catch (err) {
      setError(subnetError(err.message, language));
    }
  }
  const rows = result
    ? [
        [t("标准网段", "Network / CIDR"), result.cidr],
        [t("网络地址", "Network address"), result.network],
        [t("网段末地址", "Last address"), result.last],
        [
          t("广播地址", "Broadcast address"),
          result.broadcast ?? t("不适用", "Not applicable"),
        ],
        [t("子网掩码", "Subnet mask"), result.mask],
        [t("通配符掩码", "Wildcard mask"), result.wildcard],
        [t("首个主机地址", "First host"), result.firstHost],
        [t("最后主机地址", "Last host"), result.lastHost],
      ]
    : [];
  async function copy() {
    try {
      await copyText(
        [
          ...rows,
          [t("地址总数", "Total addresses"), result.total],
          [t("主机地址数", "Host addresses"), result.usable],
        ]
          .map((row) => row.join("\t"))
          .join("\n"),
      );
      toast(t("已复制结果", "Result copied"), "success");
    } catch {
      toast(
        t("复制失败，请手动复制。", "Copy failed. Please copy manually."),
        "error",
      );
    }
  }
  return (
    <Card>
      <CardContent className="local-tool__content batch-four-tool">
        <form onSubmit={calculate} className="local-tool__content">
          <div className="subnet-tool__inputs">
            <Field
              label={t("IPv4 地址", "IPv4 address")}
              htmlFor="subnet-address"
            >
              <Input
                id="subnet-address"
                mono
                value={address}
                placeholder="192.168.1.42"
                autoComplete="off"
                spellCheck={false}
                onChange={(e) => {
                  setAddress(e.target.value);
                  reset();
                }}
              />
            </Field>
            <Field
              label={t("CIDR 前缀 / 子网掩码", "CIDR prefix / subnet mask")}
              htmlFor="subnet-mask"
              hint={t("0–32 或连续掩码", "0–32 or a contiguous mask")}
            >
              <Input
                id="subnet-mask"
                mono
                value={mask}
                placeholder="24 / 255.255.255.0"
                autoComplete="off"
                spellCheck={false}
                onChange={(e) => {
                  setMask(e.target.value);
                  reset();
                }}
              />
            </Field>
          </div>
          <div className="button-row">
            <Button type="submit">
              <Calculator size={16} />
              {t("计算子网", "Calculate subnet")}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setAddress("192.168.1.42");
                setMask("24");
                reset();
              }}
            >
              <FlaskConical size={16} />
              {t("示例", "Example")}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setAddress("");
                setMask("");
                reset();
              }}
            >
              {t("清空", "Clear")}
            </Button>
          </div>
        </form>
        <p
          className={error ? "local-tool__error" : "local-tool__note"}
          role="status"
        >
          {error ||
            (result
              ? t("计算完成。", "Calculation complete.")
              : t(
                  "输入地址和前缀，计算网段范围。",
                  "Enter an address and prefix to calculate its range.",
                ))}
        </p>
        {result && (
          <div className="local-tool__section">
            <StatGrid
              compact
              items={[
                {
                  label: t("地址总数", "Total addresses"),
                  value: result.total.toLocaleString(language),
                },
                {
                  label: t("主机地址数", "Host addresses"),
                  value: result.usable.toLocaleString(language),
                },
              ]}
            />
            <dl className="subnet-tool__results">
              {rows.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <p className="local-tool__note">
              {result.prefix === 31
                ? t(
                    "/31 按点对点网络解释：两个地址均可作为端点，不设置广播地址。",
                    "/31 is treated as a point-to-point network: both addresses are endpoints, with no broadcast address.",
                  )
                : result.prefix === 32
                  ? t(
                      "/32 表示单个主机地址，不设置广播地址。",
                      "/32 represents a single host, with no broadcast address.",
                    )
                  : t(
                      "主机范围按普通子网排除网络地址和广播地址；特殊用途地址的实际分配限制需另行核对。",
                      "The host range excludes the network and broadcast addresses. Special-use address allocation rules still apply.",
                    )}
            </p>
            <Button variant="outline" onClick={copy}>
              <Copy size={16} />
              {t("复制结果", "Copy result")}
            </Button>
          </div>
        )}
        <p className="local-tool__note">
          {t(
            "全部计算在浏览器本地完成，不扫描网络。地址范围不代表地址已分配或能够连接。",
            "Calculated locally without scanning the network. An address range does not imply allocation or connectivity.",
          )}
        </p>
      </CardContent>
    </Card>
  );
}
