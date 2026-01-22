// app/api/adb/route.ts
import { NextResponse } from "next/server";
import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

export async function POST(req: Request) {
  try {
    const { x, y } = await req.json();

    if (x === undefined || y === undefined) {
      return NextResponse.json(
        { error: "Missing coordinates (x, y)" },
        { status: 400 }
      );
    }

    console.log(`执行 ADB 点击: x=${x}, y=${y}`);
    // 在服务端执行 adb 命令
    await execAsync(`adb shell input tap ${x} ${y}`);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("ADB Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
