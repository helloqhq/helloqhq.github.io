import { useEffect, useRef, useState } from "react";

// A new input terminates the previous job, so late results never replace current data.
export function useLocalJob(createWorker) {
  const job = useRef(null);
  const [state, setState] = useState({ busy: false, result: null, error: "" });
  function stop() {
    if (!job.current) return;
    clearTimeout(job.current.timer);
    job.current.worker.terminate();
    job.current = null;
  }
  useEffect(() => () => stop(), []);
  function reset() {
    stop();
    setState({ busy: false, result: null, error: "" });
  }
  function run(payload) {
    stop();
    setState({ busy: true, result: null, error: "" });
    try {
      const worker = createWorker();
      const current = { worker, timer: null };
      job.current = current;
      const finish = (data) => {
        if (job.current !== current) return;
        stop();
        setState({
          busy: false,
          result: data.error ? null : data,
          error: data.error || "",
        });
      };
      worker.onmessage = ({ data }) => finish(data);
      worker.onerror = () => finish({ error: "WORKER_ERROR" });
      current.timer = setTimeout(() => finish({ error: "TIMEOUT" }), 20000);
      worker.postMessage(payload);
    } catch {
      stop();
      setState({ busy: false, result: null, error: "WORKER_ERROR" });
    }
  }
  return { ...state, run, reset };
}

export function localError(code, language) {
  const messages = {
    EMPTY_INPUT: ["请先输入内容。", "Enter some content first."],
    TOO_LARGE: [
      "数据过大：最多 10 MiB、10,000 行、200 列、200,000 个单元格。",
      "Limit: 10 MiB, 10,000 rows, 200 columns and 200,000 cells.",
    ],
    INVALID_CSV: [
      "CSV 引号或分隔符有误，请检查输入。",
      "Invalid CSV quoting or delimiter. Check the input.",
    ],
    INVALID_FILE: [
      "无法读取文件，请选择有效的 UTF-8 CSV 或 XLSX 文件。",
      "Cannot read this file. Choose a valid UTF-8 CSV or XLSX file.",
    ],
    INVALID_HEADER: [
      "表头行超出数据范围。",
      "The header row is outside the data range.",
    ],
    EMPTY_HEADER: [
      "表头不能包含空名称，请补全表头。",
      "Column names cannot be empty. Complete the header row.",
    ],
    DUPLICATE_HEADER: [
      "表头名称重复，请修改后重试。",
      "Duplicate column names. Rename them and try again.",
    ],
    EXTRA_COLUMNS: [
      "数据行的列数超过表头，请检查表头行或分隔符。",
      "A data row has more columns than the header. Check the header row or delimiter.",
    ],
    WORKER_ERROR: [
      "处理器启动失败，请刷新页面后重试。",
      "Could not start processing. Refresh and try again.",
    ],
    TIMEOUT: [
      "处理超时，请减少内容后重试。",
      "Processing timed out. Try a smaller input.",
    ],
  };
  return messages[code]?.[language === "en" ? 1 : 0] || code;
}
