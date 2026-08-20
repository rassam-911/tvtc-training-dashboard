import { useRef, useState } from "react";
import { FileSpreadsheet, CheckCircle2, UploadCloud, Clock, ListOrdered } from "lucide-react";

export interface FileStatus {
  name: string;
  records: number;
  uploadedAt: Date;
}

interface Props {
  title: string;
  subtitle: string;
  status?: FileStatus | undefined;
  onFile: (file: File) => void;
}

export function FileDrop({ title, subtitle, status, onFile }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file) onFile(file);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        handleFiles(e.dataTransfer.files);
      }}
      className={`group flex cursor-pointer flex-col items-center gap-3 rounded-2xl border-2 border-dashed p-6 text-center transition-all duration-300 ${
        status
          ? "border-success/50 bg-success/5"
          : dragging
            ? "scale-[1.01] border-primary bg-primary/5"
            : "border-border bg-card hover:border-primary/60 hover:bg-secondary/60"
      }`}
    >
      <div
        className={`flex size-12 items-center justify-center rounded-xl transition-colors ${
          status ? "bg-success/15 text-success" : "bg-primary/10 text-primary"
        }`}
      >
        {status ? <CheckCircle2 className="size-6" /> : <FileSpreadsheet className="size-6" />}
      </div>
      <div>
        <p className="text-base font-bold text-foreground">{title}</p>
        <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
      </div>

      {status ? (
        <div className="w-full space-y-2 rounded-xl border border-success/25 bg-card p-3 text-right">
          <p className="flex items-center gap-2 text-xs font-bold text-success">
            <CheckCircle2 className="size-4" /> تم الرفع بنجاح
          </p>
          <p className="truncate text-xs font-medium text-foreground">{status.name}</p>
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <ListOrdered className="size-3.5" /> عدد السجلات المقروءة:{" "}
            <strong className="text-foreground">{status.records}</strong>
          </p>
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <Clock className="size-3.5" /> تاريخ الرفع:{" "}
            {status.uploadedAt.toLocaleString("ar-SA-u-ca-gregory-nu-latn", {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </p>
        </div>
      ) : (
        <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
          <UploadCloud className="size-4" />
          <span>اسحب الملف هنا أو اضغط للاختيار</span>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept=".csv,text/csv"
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />
    </div>
  );
}
