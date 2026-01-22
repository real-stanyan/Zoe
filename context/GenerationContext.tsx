// context/GenerationContext.tsx
"use client";

import React, {
  createContext,
  useContext,
  useState,
  ReactNode,
  Dispatch,
  SetStateAction,
} from "react";

interface GenerationContextType {
  thinking: string;
  result: string;
  isLoading: boolean;
  // 🔥 1. 新增：截图状态类型 (可以是 Base64 字符串 或 null)
  screenshot: string | null;

  setThinking: Dispatch<SetStateAction<string>>;
  setResult: Dispatch<SetStateAction<string>>;
  setIsLoading: Dispatch<SetStateAction<boolean>>;
  // 🔥 2. 新增：截图状态的 Setter
  setScreenshot: Dispatch<SetStateAction<string | null>>;

  clearAll: () => void;
}

const GenerationContext = createContext<GenerationContextType | undefined>(
  undefined
);

export const GenerationProvider = ({ children }: { children: ReactNode }) => {
  const [thinking, setThinking] = useState("");
  const [result, setResult] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // 🔥 3. 初始化 screenshot 状态
  const [screenshot, setScreenshot] = useState<string | null>(null);

  const clearAll = () => {
    setThinking("");
    setResult("");
    // 🔥 4. 清空所有内容时，也把截图清空
    setScreenshot(null);
  };

  return (
    <GenerationContext.Provider
      value={{
        thinking,
        result,
        isLoading,
        screenshot, // 导出 screenshot
        setThinking,
        setResult,
        setIsLoading,
        setScreenshot, // 导出 setScreenshot
        clearAll,
      }}
    >
      {children}
    </GenerationContext.Provider>
  );
};

export const useGeneration = () => {
  const context = useContext(GenerationContext);
  if (!context) {
    throw new Error("useGeneration must be used within a GenerationProvider");
  }
  return context;
};
