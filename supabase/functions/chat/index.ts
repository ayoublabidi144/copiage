import { handleChat } from "../_shared/chat-handler.ts";

Deno.serve((req) => handleChat(req));
