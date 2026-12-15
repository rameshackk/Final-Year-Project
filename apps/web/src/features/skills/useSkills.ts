import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { skillsApi, CreateOfferPayload } from './skillsApi.js';

export function useSkills() {
  const queryClient = useQueryClient();

  const skillsQuery = useQuery({
    queryKey: ['skills'],
    queryFn: skillsApi.getAllSkills,
  });

  const offersQuery = useQuery({
    queryKey: ['my-offers'],
    queryFn: skillsApi.getMyOffers,
  });

  const wantsQuery = useQuery({
    queryKey: ['my-wants'],
    queryFn: skillsApi.getMyWants,
  });

  const createOfferMutation = useMutation({
    mutationFn: (payload: CreateOfferPayload) => skillsApi.createOffer(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-offers'] });
      queryClient.invalidateQueries({ queryKey: ['me'] });
    },
  });

  const deleteOfferMutation = useMutation({
    mutationFn: (id: string) => skillsApi.deleteOffer(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-offers'] });
      queryClient.invalidateQueries({ queryKey: ['me'] });
    },
  });

  const submitCertificateMutation = useMutation({
    mutationFn: ({ skillId, fileData, note }: { skillId: string; fileData: string; note?: string }) =>
      skillsApi.submitCertificate(skillId, fileData, note),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-credentials'] });
      queryClient.invalidateQueries({ queryKey: ['me'] });
    },
  });

  return {
    skills: skillsQuery.data || [],
    offers: offersQuery.data || [],
    wants: wantsQuery.data || [],
    isLoading: skillsQuery.isLoading || offersQuery.isLoading,
    createOffer: createOfferMutation.mutateAsync,
    isCreatingOffer: createOfferMutation.isPending,
    createOfferError: createOfferMutation.error,
    deleteOffer: deleteOfferMutation.mutateAsync,
    submitCertificate: submitCertificateMutation.mutateAsync,
    isSubmittingCertificate: submitCertificateMutation.isPending,
  };
}
