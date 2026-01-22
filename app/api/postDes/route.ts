import { NextResponse } from "next/server";
import { exec } from "child_process";
import util from "util";
import ollama from "ollama";
import sharp from "sharp"; // 1. 引入图片处理库

const execAsync = util.promisify(exec);

export async function POST() {
  try {
    // 1. 获取截图
    console.log("📸 正在截取屏幕...");
    // 注意：增加 maxBuffer 防止高分辨率手机截图截断
    const { stdout: imageBuffer } = await execAsync(
      "adb exec-out screencap -p",
      {
        encoding: "buffer",
        maxBuffer: 20 * 1024 * 1024,
      }
    );

    // 2. ✨ 关键步骤：压缩图片 ✨
    // 原始截图通常有 2-5MB，压缩后可降至 100KB 左右，极大提升 Ollama 速度
    console.log("📉 正在压缩图片...");
    const compressedBuffer = await sharp(imageBuffer as Buffer)
      .resize({ width: 1000, withoutEnlargement: true }) // 限制最大宽度为 1000px
      .jpeg({ quality: 80 }) //以此质量转为 JPEG
      .toBuffer();

    const imageBase64 = compressedBuffer.toString("base64");
    console.log(`📉 图片已压缩: ${(imageBase64.length / 1024).toFixed(2)} KB`);

    // 3. 优化后的 Prompt：专注于小红书帖子内容理解
    const systemPrompt = `
      你是一个极度严谨的小红书内容分析师。你的任务是为下游AI提取真实、准确的图文信息，**严禁任何形式的画面脑补**。

      当前输入是一张小红书截图。请按以下逻辑分析，输出扁平化 JSON：

      1.  **保健品垂类判定 (is_health_supplement)**：
          * **判定标准**：是否为**实物**且**可口服**的保健食品/药品（如维生素、胶原蛋白、中药、颗粒、口服液）。
          * **⚠️ 绝对排除**：APP、AI工具、医疗器械、健身器材、外用护肤品、普通生鲜食品。
          * *针对本图：如果是 'ChatGPT Health' 这种软件功能，必须填 "no"！*

      2.  **视觉画面 (visual_content)**：
          * **所见即所得**：只描述眼睛真实看到的东西。
          * **类型识别**：首先判断图片类型（是“实拍照片”、“手机截屏”、“纯文字海报”还是“手绘图”）。
          * **⚠️ 反幻觉指令**：如果画面是手机截屏或纯文字，**绝对不要**描写“博主手持产品”、“放在桌子上”或“光影质感”。如果是截屏，直接描述：“这是一张包含文字内容的手机界面截图”。

      3.  **笔记正文核心 (text_summary)**：
          * 概括文案核心剧情。
          * 如果是软件/工具，重点提取：它能帮用户做什么（功能），解决了什么效率问题。
          * 如果是实物，提取痛点和效果。

      4.  **情感与语气 (sentiment)**：
          * 分析博主是“激动分享新资讯”、“客观新闻搬运”还是“个人使用评测”。

      **JSON 输出模版:**
      {
        "is_health_supplement": "yes/no", 
        "visual_content": "客观描述画面。如果是截图，请说明是'关于XX内容的界面截图'，严禁编造人物动作。",
        "text_summary": "一句话概括核心信息（功能介绍/产品体验/资讯发布）。",
        "key_phrases": ["关键词1", "关键词2"],
        "sentiment": "情绪基调（如：资讯速递、科技感、冷静客观）。",
        "brand_product": "品牌 - 具体名称（若是软件直接写软件名）"
      }
      `;

    console.log("🤖 正在分析帖子内容...");

    // 4. 调用 Ollama
    const response = await ollama.chat({
      model: "minicpm-v:latest", // 建议使用 minicpm-v 或 qwen2.5-vl
      messages: [
        {
          role: "user",
          content: systemPrompt,
          images: [imageBase64],
        },
      ],
      stream: false,
      format: "json", // 强制 JSON 模式
      options: {
        temperature: 0.1, // 低温，确保描述客观准确
      },
    });

    const aiContent = response.message.content;
    console.log("✅ 分析结果:", aiContent);

    // 5. 解析结果
    let parsedResult;
    try {
      // 移除可能存在的 Markdown 代码块包裹
      const cleanJson = aiContent.replace(/```json|```/g, "").trim();
      parsedResult = JSON.parse(cleanJson);
    } catch (e) {
      console.error("JSON 解析失败，降级处理");
      // 如果解析失败，直接把原始内容塞进去，避免前端报错
      parsedResult = { summary: aiContent };
    }

    return NextResponse.json({
      success: true,
      data: parsedResult,
      screenshot: imageBase64,
      // 如果不需要前端显示图片，可以去掉下面这行以减少传输体积
      // screenshot: imageBase64,
    });
  } catch (error: any) {
    console.error("API Error:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
