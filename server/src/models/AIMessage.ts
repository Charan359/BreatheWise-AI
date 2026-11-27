import mongoose, { Document, Schema } from 'mongoose';

export interface IAIMessage extends Document {
  messageId: string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  structuredResponse?: Record<string, unknown>;
  createdAt: Date;
}

const AIMessageSchema = new Schema<IAIMessage>(
  {
    messageId: { type: String, required: true, unique: true },
    conversationId: { type: String, required: true, index: true },
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true },
    structuredResponse: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

AIMessageSchema.index({ conversationId: 1, createdAt: 1 });

export const AIMessage = mongoose.model<IAIMessage>('AIMessage', AIMessageSchema);
