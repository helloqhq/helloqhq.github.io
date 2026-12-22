import { useMemo, useState } from "react";
import { Copy, Plus, Trash2 } from "lucide-react";
import { Badge, Button, Card, CardContent, Field, Input, Select, StatGrid } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText } from "../lib/tool-utils";
import {
  COMMON_DISK_PRESETS,
  COMMON_PARTITION_SIZES,
  calcPartitionMB,
  planDiskPartitions,
} from "../lib/disk-partition";
import "./local-tools.css";
import "./bejson-batch8.css";

const BAR_COLORS = ["#2563eb", "#059669", "#d97706", "#7c3aed", "#dc2626", "#0891b2", "#4f46e5", "#db2777"];

export function DiskPartitionCalculatorTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();

  const [targetGB, setTargetGB] = useState("100");
  const [fsType, setFsType] = useState("ntfs");

  // Multi-partition planner
  const [diskCapacity, setDiskCapacity] = useState("1");
  const [diskUnit, setDiskUnit] = useState("TB");
  const [partitions, setPartitions] = useState([
    { label: "C: System", gb: "200" },
    { label: "D: Apps", gb: "300" },
    { label: "E: Data", gb: "400" },
  ]);

  const singleResult = useMemo(() => {
    try {
      return {
        ok: true,
        ntfs: calcPartitionMB(targetGB, "ntfs"),
        fat32: calcPartitionMB(targetGB, "fat32"),
        exact: calcPartitionMB(targetGB, "exact"),
      };
    } catch {
      return { ok: false };
    }
  }, [targetGB]);

  const plan = useMemo(() => {
    try {
      return {
        ok: true,
        data: planDiskPartitions({ diskCapacity, diskUnit, fsType, partitions }),
      };
    } catch {
      return { ok: false };
    }
  }, [diskCapacity, diskUnit, fsType, partitions]);

  function updatePartition(idx, field, val) {
    setPartitions((prev) => prev.map((p, i) => (i === idx ? { ...p, [field]: val } : p)));
  }

  function addPartition() {
    const letters = "CDEFGHIJKLMNOPQRSTUVWXYZ";
    const nextLetter = letters[partitions.length] || `P${partitions.length + 1}`;
    setPartitions((prev) => [...prev, { label: `${nextLetter}:`, gb: "100" }]);
  }

  function removePartition(idx) {
    setPartitions((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleCopy(val, label) {
    try {
      await copyText(String(val));
      toast(t(`已复制 ${label} (${val} MB)`, `Copied ${label} (${val} MB)`), "success");
    } catch {
      toast(t("复制失败", "Copy failed"), "error");
    }
  }

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="b8-panel">
          <div className="b8-panel__head">
            <h3>{t("单分区整数容量计算（Windows 资源管理器精准显示整数 GB）", "Single Partition Integer GB → MB Calculator")}</h3>
          </div>
          <div className="b8-grid-2">
            <Field label={t("目标整数分区容量 (GB)", "Target Integer Size (GB)")}>
              <Input mono type="number" min="1" step="1" value={targetGB} onChange={(e) => setTargetGB(e.target.value)} />
            </Field>
            <Field label={t("分区文件系统 / 对齐标准", "Filesystem / Alignment Formula")}>
              <Select value={fsType} onChange={(e) => setFsType(e.target.value)}>
                <option value="ntfs">{t("NTFS 柱面整数公式（Windows 经典推荐）", "NTFS Cylinder-Aligned (Windows Classic)")}</option>
                <option value="fat32">{t("FAT32 整数公式（(G-1)×4 + 1024×G）", "FAT32 Formula ((G-1)×4 + 1024×G)")}</option>
                <option value="exact">{t("纯 1024 MiB 换算（Linux / GPT 精确值）", "Exact 1024 MiB (Linux / GPT)")}</option>
              </Select>
            </Field>
          </div>

          {singleResult.ok ? (
            <div className="b8-kv-grid">
              {[
                { id: "ntfs", label: t("NTFS 推荐输入值 (MB)", "NTFS Input Value (MB)"), val: singleResult.ntfs },
                { id: "fat32", label: t("FAT32 推荐输入值 (MB)", "FAT32 Input Value (MB)"), val: singleResult.fat32 },
                { id: "exact", label: t("精确 1024 倍数 (MiB)", "Exact 1024× (MiB)"), val: singleResult.exact },
              ].map((item) => (
                <div className="b8-kv-card" key={item.id}>
                  <div className="b8-kv-card__head">
                    <span className="b8-kv-card__label">{item.label}</span>
                    <Button variant="ghost" size="sm" onClick={() => handleCopy(item.val, item.label)}>
                      <Copy size={13} />
                    </Button>
                  </div>
                  <div className="b8-kv-card__value">{item.val} MB</div>
                </div>
              ))}
            </div>
          ) : (
            <p className="local-tool__error">{t("请输入大于 0 的整数 GB 数值。", "Enter a positive GB value.")}</p>
          )}
        </div>

        <div className="b8-panel">
          <div className="b8-panel__head">
            <h3>{t("整盘多分区规划器（自动换算厂商标称容量 → 实际可用 GiB）", "Full Disk Multi-Partition Planner")}</h3>
            <Button variant="secondary" size="sm" onClick={addPartition}>
              <Plus size={14} />
              {t("新增分区", "Add Partition")}
            </Button>
          </div>

          <div className="b8-pills">
            {COMMON_DISK_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                className="b8-pill"
                onClick={() => {
                  setDiskCapacity(String(p.capacity));
                  setDiskUnit(p.unit);
                }}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="b8-grid-2">
            <Field label={t("硬盘标称总容量", "Nominal Disk Capacity")}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 90px", gap: 8 }}>
                <Input mono type="number" min="1" step="any" value={diskCapacity} onChange={(e) => setDiskCapacity(e.target.value)} />
                <Select value={diskUnit} onChange={(e) => setDiskUnit(e.target.value)}>
                  <option value="GB">GB</option>
                  <option value="TB">TB</option>
                </Select>
              </div>
            </Field>
            {plan.ok && (
              <StatGrid
                compact
                items={[
                  { label: t("系统实际可用容量", "Actual Usable Space"), value: `${plan.data.disk.usableGiB} GiB` },
                  {
                    label: t("剩余未分配空间", "Unallocated Space"),
                    value: `${plan.data.remainingGiB} GiB`,
                  },
                ]}
              />
            )}
          </div>

          {plan.ok && (
            <>
              <div className="b8-partition-bar">
                {plan.data.items.map((item, idx) => (
                  <div
                    key={idx}
                    className="b8-partition-seg"
                    style={{
                      width: `${Math.max(4, Math.min(100, item.percent))}%`,
                      backgroundColor: BAR_COLORS[idx % BAR_COLORS.length],
                    }}
                    title={`${item.label}: ${item.inputMB} MB (${item.percent}%)`}
                  >
                    {item.label} ({item.targetGB}G)
                  </div>
                ))}
              </div>
              {plan.data.exceeded && (
                <div className="b8-banner b8-banner--danger">
                  {t(
                    `已分配总容量 (${plan.data.allocatedGiB} GiB) 超过硬盘实际可用容量 (${plan.data.disk.usableGiB} GiB)，请调小部分分区！`,
                    `Allocated space (${plan.data.allocatedGiB} GiB) exceeds usable disk capacity (${plan.data.disk.usableGiB} GiB).`,
                  )}
                </div>
              )}
            </>
          )}

          <div style={{ display: "grid", gap: 8 }}>
            {partitions.map((p, idx) => {
              const planned = plan.ok ? plan.data.items[idx] : null;
              return (
                <div
                  key={idx}
                  className="b8-partition-row"
                >
                  <Input value={p.label} onChange={(e) => updatePartition(idx, "label", e.target.value)} />
                  <Input mono type="number" min="1" value={p.gb} onChange={(e) => updatePartition(idx, "gb", e.target.value)} placeholder="GB" />
                  <div className="b8-actions">
                    <Badge>{planned?.valid ? `${planned.inputMB} MB` : "—"}</Badge>
                    {planned?.valid && (
                      <Button variant="ghost" size="sm" onClick={() => handleCopy(planned.inputMB, p.label)}>
                        <Copy size={13} />
                      </Button>
                    )}
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => removePartition(idx)} disabled={partitions.length <= 1}>
                    <Trash2 size={14} />
                  </Button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="b8-panel">
          <div className="b8-panel__head">
            <h3>{t("常用整数分区速查表", "Common Integer Partition Quick Reference")}</h3>
          </div>
          <div className="local-tool__table-scroll">
            <table className="local-tool__table">
              <thead>
                <tr>
                  <th>{t("目标显示 (GB)", "Target (GB)")}</th>
                  <th>{t("NTFS 输入值 (MB)", "NTFS Input (MB)")}</th>
                  <th>{t("FAT32 输入值 (MB)", "FAT32 Input (MB)")}</th>
                  <th>{t("1024 精确值 (MiB)", "Exact (MiB)")}</th>
                </tr>
              </thead>
              <tbody>
                {COMMON_PARTITION_SIZES.map((gb) => {
                  const ntfs = calcPartitionMB(gb, "ntfs");
                  const fat32 = calcPartitionMB(gb, "fat32");
                  const exact = calcPartitionMB(gb, "exact");
                  return (
                    <tr key={gb}>
                      <td><strong>{gb} GB</strong></td>
                      <td><code>{ntfs}</code></td>
                      <td><code>{fat32}</code></td>
                      <td><code>{exact}</code></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
