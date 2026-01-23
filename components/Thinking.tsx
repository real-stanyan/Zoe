// components/Thinking.tsx
"use client";

import React, { useEffect, useRef } from "react";
import { useGeneration } from "@/context/GenerationContext";
import { ScrollArea } from "@/components/ui/scroll-area";

const Thinking = () => {
  const { thinking, isLoading } = useGeneration();
  const scrollRef = useRef<HTMLDivElement>(null);

  // 自动滚动逻辑
  useEffect(() => {
    if (scrollRef.current) {
      const scrollElement = scrollRef.current.querySelector(
        "[data-radix-scroll-area-viewport]"
      );
      if (scrollElement) {
        requestAnimationFrame(() => {
          scrollElement.scrollTop = scrollElement.scrollHeight;
        });
      }
    }
  }, [thinking]);

  // 解析内容函数：将包含 <img ... /> 的字符串拆分为 React 节点数组
  const renderContent = (content: string) => {
    if (!content) return null;

    // 正则捕获：匹配 <img src="..." />
    // 使用捕获组 () 可以在 split 后保留分隔符内容
    const parts = content.split(/(<img src="[^"]+" \/>)/g);

    return parts.map((part, index) => {
      // 检查是否是 img 标签
      if (part.startsWith("<img") && part.includes("src=")) {
        // 提取 src 属性
        const match = part.match(/src="([^"]+)"/);
        const src = match ? match[1] : "";
        if (src) {
          return (
            <div key={index} className="my-3 flex justify-center">
              {/* 这里的图片样式可以根据需要调整，比如限制最大宽度 */}
              <img
                src={src}
                alt="Process Screenshot"
                className="rounded-lg border border-gray-200 shadow-sm max-w-[80%] object-contain animate-in fade-in zoom-in-95 duration-300"
              />
            </div>
          );
        }
        return null;
      }

      // 普通文本，处理换行符保留
      if (part.trim() === "") return null; // 过滤掉纯空行，或者可以选择保留

      return (
        <span key={index} className="whitespace-pre-wrap">
          {part}
        </span>
      );
    });
  };

  return (
    <div className="border-2 rounded-lg bg-gray-50 flex flex-col h-full w-full overflow-hidden shadow-sm">
      {/* 头部标题 */}
      <div className="flex items-center gap-2 p-3 border-b border-gray-200 bg-white shrink-0">
        <span className="text-purple-600 font-bold text-sm">🧠 思考过程</span>
        {isLoading && !thinking && (
          <span className="animate-pulse text-xs text-gray-400">
            正在初始化...
          </span>
        )}
      </div>

      <div className="flex-1 min-h-0 relative">
        <ScrollArea ref={scrollRef} className="h-full w-full p-4 bg-white">
          <div className="text-sm text-gray-700 font-mono leading-relaxed pb-4">
            {thinking ? (
              renderContent(thinking)
            ) : (
              <div className="flex flex-col items-center justify-center h-40 text-gray-400 italic">
                <span>等待任务开始...</span>
              </div>
            )}
          </div>
        </ScrollArea>
      </div>
    </div>
  );
};

export default Thinking;
