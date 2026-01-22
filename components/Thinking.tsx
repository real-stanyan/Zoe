// components/Thinking.tsx
"use client";

import React, { useEffect, useRef } from "react";
import { useGeneration } from "@/context/GenerationContext";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ImageIcon } from "lucide-react";

const Thinking = () => {
  const { thinking, isLoading, screenshot } = useGeneration();
  const scrollRef = useRef<HTMLDivElement>(null);

  // 自动滚动逻辑：监听 thinking 和 screenshot 变化
  useEffect(() => {
    if (scrollRef.current) {
      const scrollElement = scrollRef.current.querySelector(
        "[data-radix-scroll-area-viewport]"
      );
      if (scrollElement) {
        // 使用 requestAnimationFrame 确保在渲染完成后滚动
        requestAnimationFrame(() => {
          scrollElement.scrollTop = scrollElement.scrollHeight;
        });
      }
    }
  }, [thinking, screenshot]);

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

      <div className="flex flex-col flex-1 min-h-0">
        {/* === 上半部分：文字日志 === */}
        <div
          className={`w-full transition-all duration-500 ease-in-out ${
            screenshot ? "h-[60%] border-b border-gray-300" : "h-full"
          }`}
        >
          <ScrollArea ref={scrollRef} className="h-full w-full p-4 bg-white">
            <div className="whitespace-pre-wrap text-sm text-gray-700 font-mono leading-relaxed pb-4">
              {thinking || (
                <div className="flex flex-col items-center justify-center h-40 text-gray-400 italic">
                  <span>等待任务开始...</span>
                </div>
              )}
            </div>
          </ScrollArea>
        </div>

        {/* === 下半部分：图片展示 === */}
        {screenshot && (
          <div className="h-[40%] bg-gray-100 p-4 flex flex-col relative animate-in slide-in-from-bottom-5 fade-in duration-500">
            {/* 标签 */}
            <div className="absolute top-2 left-3 z-10 bg-black/60 text-white text-[10px] px-2 py-1 rounded-md backdrop-blur-sm flex items-center gap-1 shadow-sm">
              <ImageIcon size={12} />
              <span>实时视觉分析</span>
            </div>

            <div className="w-full h-full flex items-center justify-center border border-gray-200 rounded-lg bg-white shadow-inner overflow-hidden relative">
              {/* 🔥 关键修改：添加 key={screenshot} 
                  强制 React 在图片内容变化时重新渲染组件，
                  解决 Base64 切换时不刷新的问题，并触发 fade-in 动画 
              */}
              <img
                key={screenshot}
                src={screenshot}
                alt="Post Analysis Screenshot"
                className="w-full h-full object-contain animate-in fade-in zoom-in-95 duration-300"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Thinking;
