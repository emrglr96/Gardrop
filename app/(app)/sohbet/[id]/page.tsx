import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getMyChat, listMessages, markRead } from "@/lib/data/chats";
import { ChatView } from "@/components/chat-view";

export const metadata = { title: "Çekmece" };

export default async function SohbetPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const chat = await getMyChat(user.id, id);
  if (!chat) notFound();
  const messages = await listMessages(chat.id);
  await markRead(chat.id, user.id);
  return <ChatView chatId={chat.id} meId={user.id} partnerName={chat.partner_name} initial={messages} back={chat.wardrobe_id ? `/gardrop/${chat.wardrobe_id}` : "/"} />;
}
