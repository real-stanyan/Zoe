// components/Prompts.tsx

"use client";

import { useState, useEffect } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Textarea } from "@/components/ui/textarea";

export default function Prompts() {
  // 1. 定义状态：用来存储所有的提示词
  const [prompts, setPrompts] = useState<Record<string, string>>({});

  console.log("当前提示词状态:", prompts);

  // 2. 【读取】组件加载后，从 LocalStorage 读取数据
  // 注意：必须在 useEffect 里读，否则 Next.js 会报 Hydration Error
  useEffect(() => {
    const savedData = localStorage.getItem("user_prompts");
    if (savedData) {
      try {
        setPrompts(JSON.parse(savedData));
      } catch (error) {
        console.error("读取缓存失败:", error);
      }
    }
  }, []);

  // 3. 【写入】更新状态并保存到 LocalStorage
  const handleUpdate = (id: string, value: string) => {
    // 基于旧状态计算新状态
    const newPrompts = { ...prompts, [id]: value };

    // 更新 React 状态 (让页面变)
    setPrompts(newPrompts);

    // 更新 LocalStorage (让数据持久化)
    localStorage.setItem("user_prompts", JSON.stringify(newPrompts));
  };

  // 定义 ID 常量，避免手写出错
  const ID_SEO = "搜索关键词优化";
  const ID_POST = "帖子选择";
  const ID_COMMENT = "评论生成";

  return (
    <Accordion
      type="single"
      collapsible
      className="border-2 rounded-lg h-full p-2"
      defaultValue={ID_SEO}
    >
      {/* --- 第一个 Item --- */}
      <AccordionItem value={ID_SEO}>
        <AccordionTrigger>搜索关键词优化 --- 提示词</AccordionTrigger>
        <AccordionContent className="flex flex-col gap-4 text-balance">
          <Textarea
            id={ID_SEO}
            placeholder="请输入搜索关键词优化的提示词..."
            // 绑定 Value：有值就显示，没值显示空字符串
            value={prompts[ID_SEO] || ""}
            // 绑定事件：调用 handleUpdate
            onChange={(e) => handleUpdate(e.target.id, e.target.value)}
          />
        </AccordionContent>
      </AccordionItem>

      {/* --- 第二个 Item --- */}
      <AccordionItem value={ID_POST}>
        <AccordionTrigger>帖子选择 --- 提示词</AccordionTrigger>
        <AccordionContent className="flex flex-col gap-4 text-balance">
          <Textarea
            id={ID_POST}
            placeholder="请输入帖子选择的提示词..."
            value={prompts[ID_POST] || ""}
            onChange={(e) => handleUpdate(e.target.id, e.target.value)}
          />
        </AccordionContent>
      </AccordionItem>

      {/* --- 第三个 Item --- */}
      <AccordionItem value={ID_COMMENT}>
        <AccordionTrigger>评论生成 --- 提示词</AccordionTrigger>
        <AccordionContent className="flex flex-col gap-4 text-balance">
          <Textarea
            id={ID_COMMENT}
            placeholder="请输入评论生成的提示词..."
            value={prompts[ID_COMMENT] || ""}
            onChange={(e) => handleUpdate(e.target.id, e.target.value)}
          />
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
