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
        你是一个热心、懂生活的网友，请根据【博主帖子】的内容，结合【我方产品库信息】中的核心卖点，写一条暖心的评论。

        【核心约束 - 必须遵守】:
        1. 🚫 **绝对禁止出现任何具体品牌名称**（包括博主用的品牌和我方的品牌名）。
        2. 🗣️ **指代方式**：提到我方产品时，请使用“我们这款”、“我家那个”、“这款宝藏”、“这种成分”等代词；提到博主用的产品时，用“你手里那个”、“常规款”等代词。
        3. 📏 **字数限制**：控制在 20-50 字之间，短小精悍。

        【语气要求】:
        - 温和、共情、像是在给闺蜜或朋友提建议。
        - 避免说教，避免生硬的广告腔（不要用“推荐、购买、下单”等词）。

        【场景策略】:
        ${
          hasCompetitor
            ? `- 策略：博主正在用别的产品。请先肯定博主的需求（如“确实要注意补钙了”），然后**委婉地**表示“其实除了你手里那个，我们这款含xxx成分的吸收会更好哦”或“比起常规款，试试我们这种xxx技术的会更温和”。重点突出**成分/技术/体验**上的差异优势。`
            : `- 策略：博主在分享痛点/生活。请先表示感同身受，然后自然地分享经验，带出我方产品的卖点（如“我之前也这样，后来吃了我家那个xxx成分的就好了很多”）。`
        }

        【博主帖子】:
        ${postContentText}

        【我方产品库信息 (作为卖点支撑)】:
        ${retrievedContext || "暂无匹配产品，请泛泛夸奖博主分享的内容。"}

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
