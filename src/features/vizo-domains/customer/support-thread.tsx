"use client";

import { useState } from "react";
import { z } from "zod";

import { formatDate } from "../shared/format";
import { messageRow } from "../shared/schemas";
import { Feedback, Field, Pager, Panel, QueryState, styles } from "../shared/ui";
import { useDomainAction, useDomainQuery } from "../shared/use-domain";

const messages = z.array(messageRow);

export function SupportThread({ order, admin = false }: { order: string; admin?: boolean }) {
  const [page, setPage] = useState(1);
  const [text, setText] = useState("");
  const thread = useDomainQuery(admin ? "get_api_admin_domains_orders_id_support" : "get_api_my_domains_orders_id_support", messages, { path: { id: order }, query: { page } });
  const action = useDomainAction();
  return <Panel title={admin ? "Customer support conversation" : "Support for this order"} description={admin ? undefined : "Do not send passwords, card numbers or transfer codes."}>
    <QueryState query={thread} empty="No messages yet.">
      <ul className="space-y-3">{thread.data?.map((item) => <li key={item.id} className={`rounded-xl p-3 text-sm ${item.mine ? "bg-indigo-50" : "bg-slate-100"}`}>
        <p className="text-xs text-slate-600">{item.mine ? "You" : admin ? "Customer or colleague" : "Vizo support"}, {formatDate(item.at, true)}</p><p className="mt-1 whitespace-pre-wrap break-words">{item.message}</p></li>)}</ul>
      <Pager pagination={thread.pagination} disabled={thread.loading} onPage={setPage} />
    </QueryState>
    <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); if (!text.trim()) return;
      void action.run(admin ? "post_api_admin_domains_orders_id_support" : "post_api_my_domains_orders_id_support", messages, { path: { id: order }, body: { message: text.trim() } }, { success: "Message sent.", onSuccess: () => { setText(""); setPage(1); thread.reload(); }, onError: (_, outcome) => { if (outcome === "uncertain") thread.reload(); } }); }}>
      <Field label="Message">{(id) => <textarea id={id} rows={3} maxLength={2000} required value={text} onChange={(event) => setText(event.target.value)} className={styles.input} />}</Field>
      <Feedback error={action.error} notice={action.notice} />
      <button type="submit" className={styles.secondary} disabled={action.busy || !text.trim()}>{action.busy ? "Sending…" : "Send message"}</button>
    </form>
  </Panel>;
}
