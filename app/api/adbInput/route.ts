// app/api/adb/type/route.ts
import { NextResponse } from "next/server";
import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

// 1. 定义一个延时函数 (关键工具)
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function POST(req: Request) {
  try {
    const { text } = await req.json();

    if (!text) {
      return NextResponse.json({ error: "Text is required" }, { status: 400 });
    }

    console.log(`⌨️ 正在输入文字: ${text}`);

    // 2. 切换输入法
    // 加上 ignore stderr，因为有时虽然成功但会报无关紧要的警告
    await execAsync("adb shell ime set com.android.adbkeyboard/.AdbIME").catch(
      () => {}
    );

    // [关键修复]：切换输入法后，等待 500ms 让系统反应过来
    await sleep(500);

    // 3. 方案 A 升级版: 使用 Base64 发送 (推荐)
    // 为什么要用 Base64？
    // 它可以完美避开所有 Shell 转义问题（如空格、引号、Emoji、特殊符号等）
    // 只要你用的 ADBKeyBoard 版本支持 B64 (大多数都支持)
    const b64Text = Buffer.from(text).toString("base64");

    // 注意：ADBKeyBoard 接收 Base64 的 Action 通常是 ADB_INPUT_B64
    // 对应的 extra key 也是 msg
    const command = `adb shell am broadcast -a ADB_INPUT_B64 --es msg "${b64Text}"`;

    // 如果你的 ADBKeyboard 版本较老不支持 B64，请退回到下面这行（但记得保留 sleep）：
    // const safeText = text.replace(/'/g, "'\\''");
    // const command = `adb shell am broadcast -a ADB_INPUT_TEXT --es msg '${safeText}'`;

    const { stderr } = await execAsync(command);

    if (stderr) {
      console.warn("ADB Broadcast Output:", stderr);
    }

    // [关键修复]：发送文字后，等待 300-500ms 确保文字已经上屏
    await sleep(500);

    // 4. 发送回车键
    await execAsync("adb shell input keyevent 66");

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("❌ 输入失败:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
