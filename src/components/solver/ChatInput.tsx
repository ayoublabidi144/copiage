import { useCallback, useRef } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, Image, Send, Trash2, Camera } from "lucide-react";

interface ChatInputProps {
  input: string;
  setInput: (v: string) => void;
  images: string[];
  setImages: React.Dispatch<React.SetStateAction<string[]>>;
  isLoading: boolean;
  onSend: () => void;
}

const ChatInput = ({ input, setInput, images, setImages, isLoading, onSend }: ChatInputProps) => {
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const onDrop = useCallback((files: File[]) => {
    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = () => {
        if (reader.result) setImages(prev => [...prev, reader.result as string]);
      };
      reader.readAsDataURL(file);
    });
  }, [setImages]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "image/*": [".png", ".jpg", ".jpeg", ".webp"] },
    multiple: true,
  });

  const handleCameraCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    Array.from(files).forEach(file => {
      const reader = new FileReader();
      reader.onload = () => {
        if (reader.result) setImages(prev => [...prev, reader.result as string]);
      };
      reader.readAsDataURL(file);
    });
    e.target.value = "";
  };

  const handleFocus = () => {
    setTimeout(() => {
      textareaRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 300);
  };

  return (
    <div className="border-t border-border bg-background/80 backdrop-blur-xl sticky bottom-0 z-30">
      <div className="container mx-auto max-w-3xl px-4 sm:px-6 py-3 sm:py-4">
        {images.length > 0 && (
          <div className="flex gap-2 mb-3 flex-wrap">
            {images.map((img, i) => (
              <div key={i} className="relative group">
                <img src={img} alt="preview" className="w-16 h-16 sm:w-20 sm:h-20 object-cover rounded-lg border border-border" />
                <button
                  onClick={() => setImages(prev => prev.filter((_, j) => j !== i))}
                  className="absolute -top-2 -left-2 w-5 h-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-end gap-2 sm:gap-3">
          <div {...getRootProps()} className="shrink-0">
            <input {...getInputProps()} />
            <button className={`w-10 h-10 rounded-lg border flex items-center justify-center transition-all ${
              isDragActive ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:text-foreground hover:border-primary/30"
            }`}>
              {isDragActive ? <Upload className="w-5 h-5" /> : <Image className="w-5 h-5" />}
            </button>
          </div>

          <div className="shrink-0">
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleCameraCapture}
              className="hidden"
            />
            <button
              onClick={() => cameraInputRef.current?.click()}
              className="w-10 h-10 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:border-primary/30 flex items-center justify-center transition-all"
            >
              <Camera className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onFocus={handleFocus}
              onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); onSend(); } }}
              placeholder="اكتب سؤالك أو ارفع صورة الفرض..."
              rows={1}
              dir="rtl"
              className="w-full bg-muted border border-border rounded-xl px-4 py-3 text-sm resize-none focus:outline-none focus:ring-1 focus:ring-primary/50 placeholder:text-muted-foreground"
            />
          </div>

          <button
            onClick={onSend}
            disabled={isLoading || (!input.trim() && images.length === 0)}
            className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-secondary text-primary-foreground flex items-center justify-center disabled:opacity-40 hover:opacity-90 transition-opacity shrink-0"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChatInput;
