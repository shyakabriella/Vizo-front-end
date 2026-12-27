import { api } from "@/lib/api";
import type {
  WebsiteAuditHistoryResponse,
  WebsiteConsultationCreated,
  WebsiteConsultationReport,
} from "@/types/admin-website-consultation";

export async function runAdminWebsiteConsultation(
  url: string,
): Promise<WebsiteConsultationCreated> {
  const response = await api.post<{
    success: boolean;
    data: WebsiteConsultationCreated;
  }>(
    "/admin/website-audits/consultation",
    {
      url,
    },
    {
      /*
       * Consultation includes:
       * website scanning + AI interpretation.
       *
       * Do not change the global API timeout
       * because normal Vizo requests should
       * remain fast.
       */
      timeout: 120000,
    },
  );

  return response.data.data;
}

export async function getAdminWebsiteAudits(
  perPage = 50,
): Promise<WebsiteAuditHistoryResponse> {
  const response = await api.get<{
    success: boolean;
    data: WebsiteAuditHistoryResponse;
  }>("/admin/website-audits", {
    params: {
      per_page: perPage,
    },
  });

  return response.data.data;
}

export async function getAdminWebsiteAuditReport(
  publicId: string,
): Promise<WebsiteConsultationReport> {
  const response = await api.get<{
    success: boolean;
    data: {
      report: WebsiteConsultationReport;
    };
  }>(
    `/admin/website-audits/${encodeURIComponent(publicId)}/report`,
  );

  return response.data.data.report;
}

export async function downloadAdminWebsiteAuditPdf(
  publicId: string,
): Promise<void> {
  const response = await api.get<Blob>(
    `/admin/website-audits/${encodeURIComponent(publicId)}/pdf`,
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
    `vizo-website-fix-report-${publicId.toLowerCase()}.pdf`;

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

