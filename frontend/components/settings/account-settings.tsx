"use client";

import { Download, KeyRound, LogOut } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Panel } from "@/components/shared/panel";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDeleteAllData, useExport } from "@/hooks/use-me";
import { signOut } from "@/lib/auth";
import { toDay } from "@/lib/dates";
import { downloadJson } from "@/lib/download";
import { UPDATE_PASSWORD_PATH } from "@/lib/routes";

export function AccountSettings() {
  const exportData = useExport();

  return (
    <Panel title="Account and data">
      <ul className="grid gap-5 text-sm">
        <Row title="Password" description="Choose a new password for this account.">
          <Button asChild variant="outline">
            <Link href={UPDATE_PASSWORD_PATH}>
              <KeyRound aria-hidden />
              Change password
            </Link>
          </Button>
        </Row>
        <Row title="Sign out" description="Sign out in this browser.">
          <Button variant="outline" onClick={() => void signOut()}>
            <LogOut aria-hidden />
            Sign out
          </Button>
        </Row>
        <Row
          title="Export your data"
          description="One JSON file with everything you saved. It is private, so store it safely."
        >
          <Button
            variant="outline"
            disabled={exportData.isPending}
            onClick={() =>
              exportData.mutate(undefined, {
                onSuccess: (data) => downloadJson(`career-os-${toDay(new Date())}.json`, data),
              })
            }
          >
            <Download aria-hidden />
            {exportData.isPending ? "Preparing…" : "Export data"}
          </Button>
        </Row>
        <Row
          title="Delete all data"
          description="Deletes everything you saved here. Your email and password stay in Supabase."
        >
          <DeleteData />
        </Row>
      </ul>
    </Panel>
  );
}

type RowProps = { title: string; description: string; children: React.ReactNode };

function Row({ title, description, children }: RowProps) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <p>{title}</p>
        <p className="text-muted-foreground">{description}</p>
      </div>
      {children}
    </li>
  );
}

const CONFIRM_WORD = "DELETE";

function DeleteData() {
  const [typed, setTyped] = useState("");
  const deleteAll = useDeleteAllData();

  return (
    <AlertDialog onOpenChange={() => setTyped("")}>
      <AlertDialogTrigger asChild>
        <Button variant="destructive">Delete all data</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete everything you saved?</AlertDialogTitle>
          <AlertDialogDescription>
            Study sessions, goals, skills, projects, applications and settings will be gone for
            good. Export your data first if you might want it. To continue, type {CONFIRM_WORD}.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <Input
          aria-label={`Type ${CONFIRM_WORD} to confirm`}
          autoComplete="off"
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
        />
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <Button
            variant="destructive"
            disabled={typed !== CONFIRM_WORD || deleteAll.isPending}
            onClick={() => deleteAll.mutate(undefined, { onSuccess: () => void signOut() })}
          >
            {deleteAll.isPending ? "Deleting…" : "Delete all data"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
