import { NextRequest, NextResponse } from "next/server";
import { Ollama } from "ollama";
import { Pinecone } from "@pinecone-database/pinecone";
import { exec } from "child_process";
import util from "util";
import sharp from "sharp";

// --- 初始化 ---
const execAsync = util.promisify(exec);
const ollama = new Ollama();
const pc = new Pinecone({ apiKey: process.env.PINECONE_API_KEY! });
const namespace = pc.index("lurky-data").namespace("lurky-products");

/**
 * 🛠️ 工具函数：清洗 DeepSeek 的 <think> 标签
 */
function cleanDeepSeekResponse(text: string): string {
  let cleanText = text.replace(/<think>[\s\S]*?<\/think>/g, "").trim();
  return cleanText.replace(/^[\r\n]+/, "");
}

/**
 * 📸 截图工具函数
 */
async function captureScreenBase64(): Promise<string | null> {
  try {
    console.log("📸 [后台] 正在截取屏幕...");
    const { stdout: imageBuffer } = await execAsync(
      "adb exec-out screencap -p",
      {
        encoding: "buffer",
        maxBuffer: 20 * 1024 * 1024,
      }
    );

    const optimizedBuffer = await sharp(imageBuffer)
      .resize({ width: 720 })
      .jpeg({ quality: 80 })
      .toBuffer();

    return `data:image/jpeg;base64,${optimizedBuffer.toString("base64")}`;
  } catch (error) {
    console.error("❌ 截图失败:", error);
    return null;
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { summary, systemPrompt } = body;

    if (!summary) {
      return NextResponse.json({ error: "缺少 summary 参数" }, { status: 400 });
    }

    // --- 1. 并行启动截图任务 (不阻塞主流程) ---
    const screenshotPromise = captureScreenBase64();

    // --- 2. 数据预处理 & Pinecone 检索 ---
    const keyPhrases = Array.isArray(summary.key_phrases)
      ? summary.key_phrases.join(", ")
      : summary.key_phrases || "";

    const postContentText = `
    [博主帖子分析]
    - 是否保健品: ${summary.is_health_supplement || "否"}
    - 视觉内容: ${summary.visual_content || "暂无"}
    - 文本摘要: ${summary.text_summary || "暂无"}
    - 关键词: ${keyPhrases}
    - 提及品牌/产品: ${summary.brand_product || "无"}
    `;

    let prompt = "";

    // ... (保留你原有的 Pinecone 检索逻辑，为了节省篇幅简写) ...
    if (summary.is_health_supplement === "yes") {
      // 模拟 Pinecone 逻辑
      const searchInputs = keyPhrases
        ? { text: keyPhrases }
        : { text: summary.text_summary };
      const response = await namespace.searchRecords({
        query: { topK: 2, inputs: searchInputs },
        fields: ["text"],
      });
      const hits = response.result.hits || [];
      const retrievedContext = hits
        .map((hit: any, i: number) => `参考${i + 1}: ${hit.fields?.text}`)
        .join("\n");
      const hasCompetitor =
        summary.brand_product && summary.brand_product !== "无";

      prompt = `
            你是一个热心、懂生活的网友，正在浏览小红书/朋友圈。请根据【博主帖子】的内容，结合【我方产品库信息】中的核心卖点，写一条简短、暖心的评论。

            【核心约束 - 必须严格遵守】:
            1. 🚫 **绝对禁止出现品牌名**（无论是博主的还是我方的）。
            2. 🗣️ **自然指代**：
              - 提到我方时，用：“我们这款”、“我们要更xxx一点”、“这种宝藏成分”；
              - 提到博主用的产品时，用：“常规的那种”、“你用的这款”、“那种普通的”。
              - **禁止**使用“你手里这个”、“你手里的产品”这种描述，非常生硬。
            3. 📏 **字数**：20-50字，短小精悍，不要长篇大论。
            4. 🤖 **去AI味**：
              - 禁止使用“作为AI”、“建议您”、“温馨提示”等服务型话术。
              - 禁止使用“关注睡眠问题”这种书面语，要说“最近也睡不好”。
              - 语气要像在评论区闲聊，可以使用“哎呀”、“确实”、“哇”等语气词开头。

            【场景策略】:
            ${
              hasCompetitor
                ? `- 策略：博主正在用竞品。先肯定她的痛点，然后以**分享新发现**的口吻，指出我们产品在**成分或技术**上的不同。
                  - 话术参考：“确实该补补了！不过比起常规款，我家吃的这种是xxx技术的，感觉更温和好吸收呢。”`
                : `- 策略：博主在分享生活痛点。表示共情，然后自然带出我方经验。
                  - 话术参考：“我也经历过！后来换了这种含xxx成分的，真的改善了很多，你可以试试。”`
            }

            【博主帖子】:
            ${postContentText}

            【我方产品库信息 (卖点支撑)】:
            ${
              retrievedContext ||
              "暂无匹配产品，请泛泛夸奖博主分享的内容，表示羡慕或认同。"
            }

            请生成评论内容（只输出评论正文，不要带引号）：
        `;
    } else {
      prompt = `作为网友，生成一条10-50字的友好评论。帖子内容: ${postContentText}`;
    }

    // --- 3. 调用 Ollama 流式接口 ---
    console.log("🤖 正在调用 Ollama Stream...");
    const stream = await ollama.chat({
      model: "deepseek-r1:8b",
      messages: [{ role: "user", content: prompt }],
      stream: true, // 开启流
      options: { temperature: 0.6 },
    });

    const encoder = new TextEncoder();

    // --- 4. 构建 Response 流 ---
    const readable = new ReadableStream({
      async start(controller) {
        let fullResponseText = "";

        try {
          // 4.1 转发 Ollama 的流
          for await (const chunk of stream) {
            const content = chunk.message.content;
            if (content) {
              fullResponseText += content;
              // 实时发送文本片段给前端
              controller.enqueue(encoder.encode(content));
            }
          }

          // 4.2 等待截图完成
          const screenshotBase64 = await screenshotPromise;

          // 4.3 清洗评论文本 (用于 JSON 返回)
          const finalComment = cleanDeepSeekResponse(fullResponseText);

          // 4.4 发送特殊分隔符和 JSON 数据
          // 我们约定一个特殊字符串 "|||JSON_DATA|||" 来分割正文流和最后的数据
          const payload = {
            success: true,
            comment: finalComment,
            screenshot_base64: screenshotBase64,
          };

          const jsonString = JSON.stringify(payload);
          controller.enqueue(
            encoder.encode(`\n\n|||JSON_DATA|||${jsonString}`)
          );
        } catch (err) {
          console.error("Stream Error:", err);
          controller.error(err);
        } finally {
          controller.close();
        }
      },
    });

    return new NextResponse(readable, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
      },
    });
  } catch (error: any) {
    console.error("🔥 API Error:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
