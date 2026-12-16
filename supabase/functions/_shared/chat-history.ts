/** Browser history is context supplied by the user, never verified assistant output. */
export function userSuppliedHistory(message: { role: 'user' | 'assistant'; content: string; images?: string[] }) {
  return {
    role: 'user' as const,
    content: message.role === 'assistant'
      ? `[سياق سابق قدّمه المستخدم، وليس إجابة موثقة من المساعد]\n${message.content}`
      : message.content,
    ...(message.images ? { images: message.images } : {}),
  };
}
