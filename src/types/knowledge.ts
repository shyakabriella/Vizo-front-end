export type KnowledgeType =
  "faq" | "fact" | "policy" | "instruction" | "announcement";

export type KnowledgeStatus = "draft" | "published" | "archived";

export interface KnowledgeCreator {
  id: number;
  name: string;
  email: string;
}

export interface KnowledgeEntry {
  public_id: string;
  type: KnowledgeType;
  category?: string | null;
  title?: string | null;
  question?: string | null;
  content: string;
  language: string;
  source_url?: string | null;
  status: KnowledgeStatus;
  is_featured: boolean;
  sort_order: number;
  valid_from?: string | null;
  valid_until?: string | null;
  published_at?: string | null;
  metadata?: Record<string, unknown> | null;
  creator?: KnowledgeCreator | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface KnowledgeForm {
  research_urls?: string[];
  type: KnowledgeType;
  category: string;
  title: string;
  question: string;
  content: string;
  language: string;
  source_url: string;
  is_featured: boolean;
  sort_order: string;
  valid_from: string;
  valid_until: string;
}

export interface KnowledgeListResponse {
  success: boolean;
  data: {
    knowledge: {
      items: KnowledgeEntry[];
      pagination: {
        current_page: number;
        last_page: number;
        per_page: number;
        total: number;
      };
    };
  };
}

export interface KnowledgeResponse {
  success: boolean;
  message?: string;
  data: {
    entry: KnowledgeEntry;
  };
}

export interface KnowledgeMessageResponse {
  success: boolean;
  message: string;
}

export type KnowledgeDraftInput = Pick<KnowledgeForm, "type" | "language"> & {
  topic: string;
  details: string;
};

export type KnowledgeDraft = Pick<KnowledgeForm,
  "category" | "title" | "question" | "type" | "language" | "content"
> & { status: "draft" };

export type KnowledgeField = "question" | "answer" | "title" | "content";
export type KnowledgeAction = "generate" | "improve" | "fix_grammar" |
  "shorten" | "expand" | "professional" | "regenerate";

export interface AnswerClassification {
  research?: KnowledgeResearch;
  type: "faq";
  category: string;
  language: string;
}

export interface KnowledgeFieldInput {
  classify?: boolean;
  research?: boolean;
  web?: boolean;
  guidance?: string;
  type: KnowledgeType;
  language: string;
  mode: KnowledgeField;
  action: KnowledgeAction;
  current?: string;
  context?: string;
  category?: string;
  topic?: string;
  details?: string;
}

export interface KnowledgePriceCandidate {
  item: string;
  amount: number;
  currency: string;
  channel: string;
  source_url: string;
  requires_review: boolean;
  usable_as_fact: boolean;
}

export interface KnowledgeAnswerEvidence {
  status: "insufficient_information" |
    "conflicting_information" | "owner_review_required";
  requires_review: boolean;
  candidates: KnowledgePriceCandidate[];
  sources: {
    url: string;
    information: string;
    requires_review: boolean;
  }[];
  conflicts: string[];
}

export interface KnowledgeResearch {
  prices?: boolean;
  research_provider?: string;
  provider_order?: string[];
  provider_attempts?: string[];
  answer_evidence?: KnowledgeAnswerEvidence;
  status: "internal_information_found" | "external_information_found" |
    "conflicting_information" | "insufficient_information" |
    "source_unavailable" | "owner_review_required";
  retrieved_at: string;
  cached: boolean;
  primary_url: string | null;
  warnings: string[];
  conflicts: string[];
  sources: {
    title: string;
    url: string | null;
    type: string;
    identity: string;
    information: string;
    retrieved_at: string;
  }[];
  search?: {
    text: string;
    links: { title: string; url: string }[];
    supports: { end: number | null; indexes: number[] }[];
    suggestions: string;
  };
}
