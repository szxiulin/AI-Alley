import { createRoot } from "react-dom/client";
import { Reader } from "./Reader";
import type { ReaderData } from "./types";

const root = createRoot(document.getElementById("root")!);
async function load() {
  try {
    const response=await fetch("./catalog.json",{cache:"no-cache",credentials:"omit"});
    if (!response.ok) throw new Error();
    const data:ReaderData=await response.json();
    if (data.version!==1 || !Array.isArray(data.items)) throw new Error();
    root.render(<Reader data={data}/>);
  } catch {
    root.render(<div role="alert">无法加载数据。 Unable to load this edition. <button onClick={load}>重试 / Retry</button></div>);
  }
}
void load();
