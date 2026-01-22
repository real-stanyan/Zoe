import { NextResponse } from "next/server";
import { ChatOllama } from "@langchain/ollama";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";

const chatModel = new ChatOllama({
  baseUrl: "http://127.0.0.1:11434",
  model: "deepseek-r1:8b",
  temperature: 0.6,
});

export async function POST(req: Request) {
  try {
    const { userKeyword, systemPrompt } = await req.json();

    const messages = [
      // 如果前端传了 systemPrompt 就用，没传就给个默认值
      new SystemMessage(systemPrompt || "You are a helpful assistant."),
      new HumanMessage(userKeyword),
    ];

    // 1. 获取流
    const stream = await chatModel.stream(messages);

    const encoder = new TextEncoder();

    // 2. 构建 Response 流
    const readable = new ReadableStream({
      async start(controller) {
        try {
          // 为了适配你前端的解析逻辑，我们需要手动标记思考过程
          let hasStartedThinking = false;
          let hasFinishedThinking = false;

          for await (const chunk of stream) {
            // Check 1: 是否包含思考内容 (reasoning_content)
            const reasoning = chunk.additional_kwargs?.reasoning_content;

            if (reasoning) {
              // 如果是第一次收到思考内容，手动发送 <think> 标签
              if (!hasStartedThinking) {
                controller.enqueue(encoder.encode("<think>"));
                hasStartedThinking = true;
              }
              // 发送思考片段
              controller.enqueue(encoder.encode(reasoning as string));
            }

            // Check 2: 是否包含正文内容 (content)
            const content = chunk.content;

            if (content) {
              // 如果之前在思考，现在突然来了正文，说明思考结束，手动闭合 </think>
              if (hasStartedThinking && !hasFinishedThinking) {
                controller.enqueue(encoder.encode("</think>"));
                hasFinishedThinking = true;
              }
              // 发送正文片段
              controller.enqueue(encoder.encode(content as string));
            }
          }

          // 兜底：如果循环结束了还没闭合标签（极少情况）
          if (hasStartedThinking && !hasFinishedThinking) {
            controller.enqueue(encoder.encode("</think>"));
          }
        } catch (err) {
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
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
