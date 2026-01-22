import { NextResponse } from "next/server";
import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

const APP_PACKAGE = "com.xingin.xhs"; // 小红书包名

export async function POST() {
  try {
    console.log("正在尝试连接设备并重启小红书...");

    // 1. 检查设备连接
    const { stdout: devicesOutput } = await execAsync("adb devices");
    const devices = devicesOutput
      .split("\n")
      .filter((line) => line.includes("\tdevice"));

    if (devices.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "未检测到安卓设备，请检查 USB 连接",
        },
        { status: 400 }
      );
    }

    // 2. 强制停止应用
    await execAsync(`adb shell am force-stop ${APP_PACKAGE}`);
    console.log("应用已停止");

    // 3. 等待 1 秒 (稍微加长一点等待时间，确保进程完全杀掉)
    await new Promise((resolve) => setTimeout(resolve, 1000));

    // 4. 【核心修改】启动应用
    // 使用 monkey 命令模拟点击图标启动，比 am start -n 更通用
    // -p: 包名
    // -c: intent category (LAUNCHER 表示像点击桌面图标一样)
    // 1: 事件数量 (执行 1 次)
    await execAsync(
      `adb shell monkey -p ${APP_PACKAGE} -c android.intent.category.LAUNCHER 1`
    );

    // 如果上面的 monkey 命令也不行，可以尝试下面这个备用命令（二选一）：
    // await execAsync(`adb shell am start -n ${APP_PACKAGE}/com.xingin.xhs.index.v2.IndexActivity`);

    console.log("应用启动指令已发送");

    return NextResponse.json({
      success: true,
      message: "小红书已重启",
    });
  } catch (error: any) {
    console.error("执行出错:", error);
    // 即使 monkey 输出了一些非致命日志，exec 有时也会抛错，这里可以做宽容处理
    if (error.stderr && error.stderr.includes("Monkey finished")) {
      return NextResponse.json({
        success: true,
        message: "小红书已重启 (Monkey)",
      });
    }

    return NextResponse.json(
      {
        success: false,
        message: "操作失败",
        error: error.message || "Unknown error",
      },
      { status: 500 }
    );
  }
}
