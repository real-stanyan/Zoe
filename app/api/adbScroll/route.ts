import { NextRequest, NextResponse } from "next/server";
import { exec } from "child_process";
import util from "util";

// 将 exec 包装成 Promise，方便使用 await
const execPromise = util.promisify(exec);

export async function POST(req: NextRequest) {
  try {
    // 1. 解析参数
    const body = await req.json();

    // distance: 滚动的像素距离 (默认为 300px)
    // direction: 'down' (看下面的内容) 或 'up' (看上面的内容)
    const { distance = 300, direction = "down" } = body;

    // 2. 定义屏幕坐标配置 (假设屏幕宽 1080x1920，可根据实际调整)
    // centerX: 屏幕水平中心
    const centerX = 540;

    // startY: 手指触摸的起始高度 (屏幕下方 3/4 处)
    const startY = 1600;

    // 3. 计算坐标
    let endY: number;

    // ⚠️ 逻辑解析：
    // "下滑" (Scroll Down) = 想看下面的内容 = 手指向上划 (Y 变小)
    // "上滑" (Scroll Up)   = 想看上面的内容 = 手指向下划 (Y 变大)

    if (direction === "down") {
      endY = startY - Number(distance);
    } else {
      // 如果是往回翻，我们需要改变起始点逻辑，避免划出屏幕
      // 这里简单处理：如果要往回翻，手指从上面往下面划
      const reverseStartY = 500;
      const reverseEndY = reverseStartY + Number(distance);

      // 重新赋值给通用变量
      // ADB 命令逻辑：swipe <x1> <y1> <x2> <y2> <duration>
      // 此时变为：从 500 滑到 500+distance
      await runAdbSwipe(centerX, reverseStartY, centerX, reverseEndY);

      return NextResponse.json({
        success: true,
        message: `上滑 ${distance}px`,
      });
    }

    // 边界检查：防止 endY 变成负数
    if (endY < 0) endY = 10;

    // 4. 执行 ADB 命令
    // duration 设为 1000ms，确保是“拖拽”而不是“甩动”，保证距离精准
    await runAdbSwipe(centerX, startY, centerX, endY);

    return NextResponse.json({
      success: true,
      message: `已下滑 ${distance}px`,
      debug: { startY, endY },
    });
  } catch (error) {
    console.error("Scroll Error:", error);
    return NextResponse.json(
      { error: "滚动执行失败", details: String(error) },
      { status: 500 }
    );
  }
}

/**
 * 封装 ADB Swipe 命令
 */
async function runAdbSwipe(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  duration: number = 1000
) {
  const command = `adb shell input swipe ${x1} ${y1} ${x2} ${y2} ${duration}`;
  console.log(`执行命令: ${command}`);

  // 执行命令
  const { stdout, stderr } = await execPromise(command);

  if (stderr && !stderr.includes("0")) {
    // ADB 有时会输出一些非错误的 stderr，视情况处理
    console.warn("ADB Warning:", stderr);
  }
  return stdout;
}
