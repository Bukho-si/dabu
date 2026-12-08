import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { documentsAdapter } from './adapter';
import { documentsMockAdapter } from './mock';
import type { DocumentKind, DocumentsAdapter, GroupRules } from './types';

const MOCK = import.meta.env.VITE_V2_MOCK === '1';
const adapter: DocumentsAdapter = MOCK ? documentsMockAdapter : documentsAdapter;

export function useDocuments(organizationId: string | undefined) {
  const queryClient = useQueryClient();
  const enabled = Boolean(organizationId);

  const documents = useQuery({
    queryKey: ['v2', 'documents', organizationId ?? 'none'],
    queryFn: () => adapter.listDocuments(organizationId!),
    enabled,
  });

  const rules = useQuery({
    queryKey: ['v2', 'rules', organizationId ?? 'none'],
    queryFn: () => adapter.getRules(organizationId!),
    enabled,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['v2', 'documents'] });

  const createDocument = useMutation({
    mutationFn: (args: { kind: DocumentKind; title: string; content: string }) =>
      adapter.createDocument(organizationId!, args.kind, args.title, args.content),
    onSuccess: invalidate,
  });

  const archiveDocument = useMutation({
    mutationFn: (documentId: string) => adapter.archiveDocument(organizationId!, documentId),
    onSuccess: invalidate,
  });

  const setRules = useMutation({
    mutationFn: (next: GroupRules) => adapter.setRules(organizationId!, next),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['v2', 'rules'] }),
  });

  return {
    documents: documents.data ?? [],
    rules: rules.data ?? null,
    isLoading: documents.isLoading || rules.isLoading,
    errors: { documents: documents.error ?? null, rules: rules.error ?? null },
    isMock: MOCK,
    createDocument: createDocument.mutateAsync,
    archiveDocument: archiveDocument.mutateAsync,
    setRules: setRules.mutateAsync,
  };
}
