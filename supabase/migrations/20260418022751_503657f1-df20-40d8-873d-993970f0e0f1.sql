-- Add pinned, favorite, and preview columns to conversations
ALTER TABLE public.conversations
  ADD COLUMN IF NOT EXISTS pinned boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS favorite boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS last_message_preview text NOT NULL DEFAULT '';

-- Index for faster sorting/filtering by user + pinned + updated_at
CREATE INDEX IF NOT EXISTS idx_conversations_user_pinned_updated
  ON public.conversations (user_id, pinned DESC, updated_at DESC);

-- Trigger to auto-update updated_at on conversations
DROP TRIGGER IF EXISTS update_conversations_updated_at ON public.conversations;
CREATE TRIGGER update_conversations_updated_at
BEFORE UPDATE ON public.conversations
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();