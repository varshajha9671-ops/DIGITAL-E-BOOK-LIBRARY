"use client";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useState, useEffect } from "react";

export default function SearchBox() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [value, setValue] = useState(searchParams.get("q") || "");

  useEffect(() => {
    const timer = setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) params.set("q", value);
      else params.delete("q");
      router.replace(pathname + "?" + params.toString());
    }, 400);
    return () => clearTimeout(timer);
  }, [value]);

  return (
    <div className="mb-6 flex gap-2 max-w-md" role="search">
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Search book name..."
        className="input flex-1"
        autoFocus
      />
      <button type="button" onClick={() => setValue("")} className="btn btn-ghost">
        Clear
      </button>
    </div>
  );
}