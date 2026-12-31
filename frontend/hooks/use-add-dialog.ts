import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

/** The "add" pop-up of a page. It also opens from a link that ends in ?new=1. */
export function useAddDialog() {
  const router = useRouter();
  const pathname = usePathname();
  const linked = useSearchParams().has("new");
  const [open, setOpen] = useState(false);

  return {
    open: open || linked,
    show: () => setOpen(true),
    close: () => {
      setOpen(false);
      if (linked) router.replace(pathname, { scroll: false }); // so a refresh doesn't open it again
    },
  };
}
