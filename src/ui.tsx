import { useEffect, useRef, type ReactNode } from "react";
import { X, ArrowLeft, ChevronRight } from "lucide-react";
import { motion } from "motion/react";
export const asset = (file: string) => import.meta.env.BASE_URL + file;
export function go(path: string) {
  location.hash = "/" + path;
}
export function Back({
  title = "Dashboard",
  path = "",
}: {
  title?: string;
  path?: string;
}) {
  return (
    <a className="back" href={"#/" + path}>
      <ArrowLeft size={17} />
      {title}
    </a>
  );
}
export function Bar({ value }: { value: number }) {
  return (
    <div className="bar" aria-hidden>
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: value + "%" }}
        transition={{ duration: 0.4 }}
      />
    </div>
  );
}
export function Modal({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog ref={ref} onCancel={close} aria-label={title}>
      <div className="flex items-center justify-between gap-4 mb-4">
        <h2>{title}</h2>
        <button className="icon" onClick={close} aria-label="Close">
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Empty({ title, body }: { title: string; body: string }) {
  return (
    <div className="panel empty">
      <img width="62" src={asset("book.svg")} alt="" />
      <h2>{title}</h2>
      <p>{body}</p>
      <a className="button primary" href="#/practice">
        Choose practice <ChevronRight />
      </a>
    </div>
  );
}
export function toggle(list: string[], id: string) {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}
