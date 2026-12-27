import { api } from "@/lib/api";

import type {
  BusinessPresenceConsultationCreated,
  BusinessPresenceConsultationInput,
  BusinessPresenceConsultationReport,
  BusinessPresenceHistoryResponse,
} from "@/types/admin-business-presence-consultation";

import type {
  WebsiteConsultationReport,
} from "@/types/admin-website-consultation";

export async function runAdminBusinessPresenceConsultation(
  payload: BusinessPresenceConsultationInput,
): Promise<BusinessPresenceConsultationCreated> {
  const response = await api.post<{
    success: boolean;
    data: BusinessPresenceConsultationCreated;
  }>(
    "/admin/business-presence-audits/consultation",
    payload,
    {
      timeout: 120000,
    },
  );

  return response.data.data;
}

export async function getAdminBusinessPresenceAudits(
  perPage = 50,
): Promise<BusinessPresenceHistoryResponse> {
  const response = await api.get<{
    success: boolean;
    data: BusinessPresenceHistoryResponse;
  }>(
    "/admin/business-presence-audits",
    {
      params: {
        per_page: perPage,
      },
    },
  );

  return response.data.data;
}

export async function getAdminBusinessPresenceAuditReport(
  publicId: string,
): Promise<BusinessPresenceConsultationReport> {
  const response = await api.get<{
    success: boolean;

    data: {
      report:
        BusinessPresenceConsultationReport;
    };
  }>(
    `/admin/business-presence-audits/${encodeURIComponent(publicId)}/report`,
  );

  return response.data.data.report;
}

export function normalizeBusinessPresenceReport(
  report: BusinessPresenceConsultationReport,
): WebsiteConsultationReport {
  return {
    report: {
      public_id:
        report.report.public_id,

      report_type:
        report.report.report_type,

      /*
       * Existing consultation UI uses
       * "domain" as its main display name.
       *
       * For Digital Presence reports,
       * business_name becomes that display
       * value without pretending it is
       * a website domain.
       */
      domain:
        report.report.business_name,

      url: "",

      final_url: null,

      consultation_status:
        report.report
          .consultation_status,

      scanned_at:
        report.report.scanned_at,

      created_at:
        report.report.created_at,

      business_name:
        report.report.business_name,

      category:
        report.report.category,

      city:
        report.report.city,

      country:
        report.report.country,
    },

    executive_summary:
      report.executive_summary,

    scorecard:
      report.scorecard,

    summary:
      report.summary,

    strengths:
      report.strengths,

    issues:
      report.issues,

    priority_recommendations:
      report.priority_recommendations,

    quick_wins:
      report.quick_wins,

    action_plan:
      report.action_plan,

    vizo_help:
      report.vizo_help,

    success_principles:
      report.success_principles,

    cautions:
      report.cautions,

    progress:
      report.progress,

    technical_evidence:
      report.technical_evidence,

    ai:
      report.ai,

    disclaimers:
      report.disclaimers,
  };
}

export async function downloadAdminBusinessPresencePdf(
  publicId: string,
): Promise<void> {
  const response = await api.get<Blob>(
    `/admin/business-presence-audits/${encodeURIComponent(publicId)}/pdf`,
    {
      responseType: "blob",
      timeout: 60000,

      headers: {
        Accept: "application/pdf",
      },
    },
  );

  const disposition =
    response.headers[
      "content-disposition"
    ] as string | undefined;

  let filename =
    `vizo-digital-presence-${publicId.toLowerCase()}.pdf`;

  const match =
    disposition?.match(
      /filename="?([^";]+)"?/i,
    );

  if (match?.[1]) {
    filename = match[1];
  }

  const blob =
    response.data instanceof Blob
      ? response.data
      : new Blob(
          [response.data],
          {
            type: "application/pdf",
          },
        );

  const url =
    window.URL.createObjectURL(
      blob,
    );

  const anchor =
    document.createElement("a");

  anchor.href = url;
  anchor.download = filename;

  document.body.appendChild(
    anchor,
  );

  anchor.click();
  anchor.remove();

  window.setTimeout(
    () => {
      window.URL.revokeObjectURL(
        url,
      );
    },
    1000,
  );
}
