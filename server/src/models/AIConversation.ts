import mongoose, { Document, Schema } from 'mongoose';

export interface IAIConversation extends Document {
  conversationId: string;
  sessionId: string;
  title: string;
  city: string;
  createdAt: Date;
  updatedAt: Date;
}

const AIConversationSchema = new Schema<IAIConversation>(
  {
    conversationId: { type: String, required: true, unique: true, index: true },
    sessionId: { type: String, required: true, default: 'default-session', index: true },
    title: { type: String, required: true },
    city: { type: String, required: true },
  },
  { timestamps: true }
);

AIConversationSchema.index({ sessionId: 1, updatedAt: -1 });

export const AIConversation = mongoose.model<IAIConversation>('AIConversation', AIConversationSchema);
