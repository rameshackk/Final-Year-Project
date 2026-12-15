import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { authApi, LoginDto, RegisterDto, OnboardingDto } from './authApi.js';
import { useAuthStore } from '../../stores/authStore.js';

export function useAuth() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { user, isAuthenticated, setAuth, logout: clearAuthStore, updateUser } = useAuthStore();

  const meQuery = useQuery({
    queryKey: ['me'],
    queryFn: authApi.getMe,
    enabled: isAuthenticated,
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

  const loginMutation = useMutation({
    mutationFn: (credentials: LoginDto) => authApi.login(credentials),
    onSuccess: (data) => {
      setAuth(data.user, data.accessToken);
      queryClient.setQueryData(['me'], data.user);
      navigate('/dashboard');
    },
  });

  const registerMutation = useMutation({
    mutationFn: (data: RegisterDto) => authApi.register(data),
    onSuccess: (data) => {
      setAuth(data.user, data.accessToken);
      queryClient.setQueryData(['me'], data.user);
      navigate('/onboarding');
    },
  });

  const logoutMutation = useMutation({
    mutationFn: authApi.logout,
    onSettled: () => {
      clearAuthStore();
      queryClient.clear();
      navigate('/login');
    },
  });

  const onboardingMutation = useMutation({
    mutationFn: (data: OnboardingDto) => authApi.completeOnboarding(data),
    onSuccess: (updatedUser) => {
      updateUser(updatedUser);
      queryClient.setQueryData(['me'], updatedUser);
      navigate('/dashboard');
    },
  });

  return {
    user: meQuery.data || user,
    isAuthenticated,
    isLoading: loginMutation.isPending || registerMutation.isPending || meQuery.isLoading,
    login: loginMutation.mutateAsync,
    loginError: loginMutation.error,
    register: registerMutation.mutateAsync,
    registerError: registerMutation.error,
    logout: logoutMutation.mutateAsync,
    completeOnboarding: onboardingMutation.mutateAsync,
    isOnboarding: onboardingMutation.isPending,
  };
}
