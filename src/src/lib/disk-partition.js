// Pure-frontend Disk Integer Partition Calculator (Windows NTFS / FAT32 / GPT 4K).

// NTFS cylinder-alignment constant: 255 heads * 63 sectors * 512 bytes / 1024^2 = 7.84423828125 MiB
const NTFS_CYLINDER_MB = 7.84423828125;

export function calcPartitionMB(targetGB, fsType = "ntfs") {
  const g = Number(targetGB);
  if (!Number.isFinite(g) || g <= 0) {
    throw new Error("INVALID_GB");
  }
  if (fsType === "fat32") {
    return Math.ceil((g - 1) * 4 + 1024 * g);
  }
  if (fsType === "exact") {
    return Math.ceil(g * 1024);
  }
  // NTFS classic Windows integer GB display formula
  const exactMB = g * 1024;
  const cylinders = Math.ceil(exactMB / NTFS_CYLINDER_MB);
  return Math.ceil(cylinders * NTFS_CYLINDER_MB);
}

export function calcActualDiskGiB(nominalCapacity, unit = "GB") {
  const val = Number(nominalCapacity);
  if (!Number.isFinite(val) || val <= 0) {
    throw new Error("INVALID_CAPACITY");
  }
  const bytes = unit === "TB" ? val * 1e12 : val * 1e9;
  const gib = bytes / (1024 ** 3);
  const mib = bytes / (1024 ** 2);
  return {
    nominalBytes: bytes,
    usableGiB: Number(gib.toFixed(2)),
    usableMiB: Math.floor(mib),
  };
}

export function planDiskPartitions({
  diskCapacity = 1,
  diskUnit = "TB",
  fsType = "ntfs",
  partitions = [],
} = {}) {
  const disk = calcActualDiskGiB(diskCapacity, diskUnit);
  let allocatedMiB = 0;

  const items = partitions.map((part, idx) => {
    const gb = Number(part.gb);
    if (!Number.isFinite(gb) || gb <= 0) {
      return {
        index: idx + 1,
        label: part.label || `Partition ${idx + 1}`,
        targetGB: 0,
        inputMB: 0,
        actualGiB: 0,
        percent: 0,
        valid: false,
      };
    }
    const inputMB = calcPartitionMB(gb, fsType);
    allocatedMiB += inputMB;
    return {
      index: idx + 1,
      label: part.label || `Partition ${idx + 1}`,
      targetGB: gb,
      inputMB,
      actualGiB: Number((inputMB / 1024).toFixed(2)),
      percent: Number(((inputMB / disk.usableMiB) * 100).toFixed(1)),
      valid: true,
    };
  });

  const remainingMiB = disk.usableMiB - allocatedMiB;
  return {
    disk,
    fsType,
    items,
    allocatedMiB,
    allocatedGiB: Number((allocatedMiB / 1024).toFixed(2)),
    remainingMiB,
    remainingGiB: Number((remainingMiB / 1024).toFixed(2)),
    exceeded: remainingMiB < 0,
  };
}

export const COMMON_PARTITION_SIZES = [20, 50, 60, 80, 100, 120, 128, 150, 200, 250, 256, 300, 400, 500, 512, 1000, 1024];

export const COMMON_DISK_PRESETS = [
  { label: "256 GB SSD", capacity: 256, unit: "GB" },
  { label: "512 GB SSD", capacity: 512, unit: "GB" },
  { label: "1 TB SSD / HDD", capacity: 1, unit: "TB" },
  { label: "2 TB SSD / HDD", capacity: 2, unit: "TB" },
  { label: "4 TB HDD", capacity: 4, unit: "TB" },
];
