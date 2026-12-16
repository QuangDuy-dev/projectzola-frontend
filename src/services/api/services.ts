import { apiClient } from './apiClient';
import type {
  AddGroupMembersRequest,
  AdminUpdateUserRequest,
  ApiResponse,
  AuthResponse,
  AutoReplySettings,
  CartDto,
  CategoryDto,
  ChangePasswordRequest,
  ChatbotResponse,
  ChatPollDto,
  CommentDto,
  ConversationDto,
  CreateCategoryRequest,
  CreateCommentRequest,
  CreateGroupConversationRequest,
  CreatePollRequest,
  CreatePostRequest,
  CreateProductRequest,
  CreateShopRequest,
  CursorPagedResult,
  EditMessageRequest,
  FeedPostDto,
  ForgotPasswordResetRequest,
  FriendDto,
  FriendRequestDto,
  GroupEventDto,
  GroupInvitePreviewDto,
  GroupJoinRequestDto,
  LeaveGroupRequest,
  MarkReadRequest,
  MessageDeletedDto,
  MessageDto,
  MessagePinEventDto,
  MessageReactionEventDto,
  MessageReadDto,
  MuteConversationRequest,
  NotificationCountDto,
  NotificationDto,
  OnlineFriendDto,
  OrderDto,
  PagedResult,
  PaginationParams,
  PollUpdatedEventDto,
  PostDto,
  PostMediaDto,
  ProductDto,
  ProductImageDto,
  ProductSearchDto,
  ProductSearchParams,
  PublicUserProfileDto,
  ReactionRequest,
  ReviewJoinRequestDto,
  RevenueDto,
  SearchSuggestionsResponse,
  SendMessageRequest,
  SendOtpRequest,
  SendOtpResponse,
  ShipperProfileDto,
  ShopDto,
  ShopSearchDto,
  ToggleReactionRequest,
  TransferOwnershipRequest,
  UnifiedSearchParams,
  UnifiedSearchResponse,
  UpdateCategoryRequest,
  UpdateCommentRequest,
  UpdateGroupSettingsRequest,
  UpdateMemberRoleRequest,
  UpdateNicknameRequest,
  UpdatePostRequest,
  UpdateProductRequest,
  UpdateShipperProfileRequest,
  UpdateShopRequest,
  UpdateUserRequest,
  UserDto,
  UserInfoDto,
  UserPresenceStatusDto,
  UserSessionDto,
  VerifyOtpRequest,
  VotePollRequest,
} from '../../types';

// ==========================================
// 1. AUTH SERVICE
// ==========================================
export const authService = {
  async register(data: {
    username: string;
    email: string;
    password: string;
    displayName: string;
    otpCode: string;
  }): Promise<AuthResponse> {
    const res = await apiClient.post<ApiResponse<AuthResponse>>('/api/auth/register', data, {
      withCredentials: true,
    });
    return res.data.data!;
  },

  async login(data: { username?: string; identifier?: string; password: string }): Promise<AuthResponse> {
    const res = await apiClient.post<ApiResponse<AuthResponse>>('/api/auth/login', data, {
      withCredentials: true,
    });
    return res.data.data!;
  },

  async refresh(): Promise<AuthResponse> {
    const res = await apiClient.post<ApiResponse<AuthResponse>>('/api/auth/refresh', undefined, {
      withCredentials: true,
    });
    return res.data.data!;
  },

  async logout(): Promise<void> {
    await apiClient.post('/api/auth/logout', undefined, { withCredentials: true });
  },

  async logoutAll(keepCurrentSession = false): Promise<void> {
    await apiClient.post('/api/auth/logout-all', { keepCurrentSession }, { withCredentials: true });
  },

  async getSessions(): Promise<UserSessionDto[]> {
    const res = await apiClient.get<ApiResponse<UserSessionDto[]>>('/api/auth/sessions');
    return res.data.data ?? [];
  },

  async revokeSession(sessionId: string): Promise<void> {
    await apiClient.delete(`/api/auth/sessions/${encodeURIComponent(sessionId)}`);
  },

  async getMe(): Promise<UserInfoDto> {
    const res = await apiClient.get<ApiResponse<UserInfoDto>>('/api/auth/me');
    return res.data.data!;
  },

  async sendOtp(data: SendOtpRequest): Promise<SendOtpResponse> {
    const res = await apiClient.post<ApiResponse<SendOtpResponse>>('/api/auth/send-otp', data);
    return res.data.data ?? { message: res.data.message };
  },

  async verifyOtp(data: VerifyOtpRequest): Promise<{ valid: boolean }> {
    const res = await apiClient.post<ApiResponse<{ valid: boolean }>>('/api/auth/verify-otp', data);
    return res.data.data ?? { valid: res.data.success };
  },

  async forgotPasswordReset(data: ForgotPasswordResetRequest): Promise<void> {
    await apiClient.post<ApiResponse<unknown>>('/api/auth/forgot-password/reset', data);
  },

  async changePassword(data: ChangePasswordRequest): Promise<void> {
    await apiClient.post<ApiResponse<unknown>>('/api/auth/change-password', data);
  },
};

// ==========================================
// 2. USER SERVICE
// ==========================================
export const userService = {
  async getById(id: string): Promise<UserDto> {
    const res = await apiClient.get<ApiResponse<UserDto>>(`/api/users/${id}`);
    return res.data.data!;
  },

  async getPublicProfile(id: string): Promise<PublicUserProfileDto> {
    const res = await apiClient.get<ApiResponse<PublicUserProfileDto>>(`/api/users/${id}/profile`);
    return res.data.data!;
  },

  async updateProfile(data: UpdateUserRequest): Promise<UserDto> {
    const res = await apiClient.put<ApiResponse<UserDto>>('/api/users/me', data);
    return res.data.data!;
  },

  async updateAvatar(file: File): Promise<UserDto> {
    const formData = new FormData();
    formData.append('file', file);
    const res = await apiClient.post<ApiResponse<UserDto>>('/api/users/me/avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data!;
  },

  async follow(id: string): Promise<void> {
    await apiClient.post(`/api/users/${id}/follow`);
  },

  async unfollow(id: string): Promise<void> {
    await apiClient.delete(`/api/users/${id}/follow`);
  },

  async getFollowers(id: string, pagination?: PaginationParams): Promise<PagedResult<UserDto>> {
    const res = await apiClient.get<ApiResponse<PagedResult<UserDto>>>(`/api/users/${id}/followers`, {
      params: pagination,
    });
    return res.data.data!;
  },

  async getFollowing(id: string, pagination?: PaginationParams): Promise<PagedResult<UserDto>> {
    const res = await apiClient.get<ApiResponse<PagedResult<UserDto>>>(`/api/users/${id}/following`, {
      params: pagination,
    });
    return res.data.data!;
  },

  async getUserPosts(id: string, pagination?: PaginationParams): Promise<PagedResult<PostDto>> {
    const res = await apiClient.get<ApiResponse<PagedResult<PostDto>>>(`/api/users/${id}/posts`, {
      params: pagination,
    });
    return res.data.data!;
  },

  async getByUsername(username: string): Promise<PublicUserProfileDto> {
    const clean = username.trim().replace(/^@/, '');
    const res = await apiClient.get<ApiResponse<PublicUserProfileDto>>(`/api/users/by-username/${encodeURIComponent(clean)}`);
    return res.data.data!;
  },

  async searchUsers(query: string): Promise<PublicUserProfileDto[]> {
    const clean = query.trim().replace(/^@/, '');
    const res = await apiClient.get<ApiResponse<PublicUserProfileDto[]>>('/api/users/search', {
      params: { q: clean },
    });
    return res.data.data!;
  },
};

// ==========================================
// 3. FEED SERVICE
// ==========================================
export const feedService = {
  async getSocialFeed(limit = 20, cursor?: string | null): Promise<CursorPagedResult<FeedPostDto>> {
    const res = await apiClient.get<ApiResponse<CursorPagedResult<FeedPostDto>>>('/api/feed', {
      params: { limit, cursor: cursor || undefined },
    });
    return res.data.data!;
  },

  async getVideoFeed(limit = 10, cursor?: string | null): Promise<CursorPagedResult<FeedPostDto>> {
    const res = await apiClient.get<ApiResponse<CursorPagedResult<FeedPostDto>>>('/api/feed/videos', {
      params: { limit, cursor: cursor || undefined },
    });
    return res.data.data!;
  },
};

// ==========================================
// 4. POST SERVICE
// ==========================================
export const postService = {
  async getAll(pagination?: PaginationParams): Promise<PagedResult<PostDto>> {
    const res = await apiClient.get<ApiResponse<PagedResult<PostDto>>>('/api/posts', {
      params: pagination,
    });
    return res.data.data!;
  },

  async getById(id: string): Promise<PostDto> {
    const res = await apiClient.get<ApiResponse<PostDto>>(`/api/posts/${id}`);
    return res.data.data!;
  },

  async create(data: CreatePostRequest): Promise<PostDto> {
    const res = await apiClient.post<ApiResponse<PostDto>>('/api/posts', data);
    return res.data.data!;
  },

  async update(id: string, data: UpdatePostRequest): Promise<PostDto> {
    const res = await apiClient.put<ApiResponse<PostDto>>(`/api/posts/${id}`, data);
    return res.data.data!;
  },

  async delete(id: string): Promise<void> {
    await apiClient.delete(`/api/posts/${id}`);
  },

  async addMedia(id: string, file: File): Promise<PostMediaDto> {
    const formData = new FormData();
    formData.append('file', file);
    const res = await apiClient.post<ApiResponse<PostMediaDto>>(`/api/posts/${id}/media`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 240000, // Includes server-side video validation, transcode and thumbnail.
    });
    return res.data.data!;
  },

  async deleteMedia(id: string, mediaId: string): Promise<void> {
    await apiClient.delete(`/api/posts/${id}/media/${mediaId}`);
  },

  async toggleReaction(id: string, request: ReactionRequest): Promise<string | null> {
    const res = await apiClient.post<ApiResponse<{ reaction: string | null }>>(`/api/posts/${id}/reaction`, request);
    return res.data.data?.reaction ?? null;
  },

  async removeReaction(id: string): Promise<void> {
    await apiClient.delete(`/api/posts/${id}/reaction`);
  },
};

// ==========================================
// 5. COMMENT SERVICE
// ==========================================
export const commentService = {
  async getByPost(postId: string, pagination?: PaginationParams): Promise<PagedResult<CommentDto>> {
    const res = await apiClient.get<ApiResponse<PagedResult<CommentDto>>>(`/api/posts/${postId}/comments`, {
      params: pagination,
    });
    return res.data.data!;
  },

  async create(postId: string, data: CreateCommentRequest): Promise<CommentDto> {
    const res = await apiClient.post<ApiResponse<CommentDto>>(`/api/posts/${postId}/comments`, data);
    return res.data.data!;
  },

  async update(id: string, data: UpdateCommentRequest): Promise<CommentDto> {
    const res = await apiClient.put<ApiResponse<CommentDto>>(`/api/comments/${id}`, data);
    return res.data.data!;
  },

  async delete(id: string): Promise<void> {
    await apiClient.delete(`/api/comments/${id}`);
  },
};

// ==========================================
// 6. SHOPPING & PRODUCTS SERVICE
// ==========================================
export const shoppingService = {
  async getCategories(): Promise<CategoryDto[]> {
    const res = await apiClient.get<ApiResponse<CategoryDto[]>>('/api/categories');
    return res.data.data!;
  },

  async searchProducts(params: ProductSearchParams): Promise<PagedResult<ProductSearchDto>> {
    const res = await apiClient.get<ApiResponse<PagedResult<ProductSearchDto>>>('/api/search/products', {
      params,
    });
    return res.data.data!;
  },

  async searchShops(q?: string, pagination?: PaginationParams): Promise<PagedResult<ShopSearchDto>> {
    const res = await apiClient.get<ApiResponse<PagedResult<ShopSearchDto>>>('/api/search/shops', {
      params: { q, ...pagination },
    });
    return res.data.data!;
  },

  async getAllProducts(categoryId?: string, pagination?: PaginationParams): Promise<PagedResult<ProductDto>> {
    const res = await apiClient.get<ApiResponse<PagedResult<ProductDto>>>('/api/products', {
      params: { categoryId, ...pagination },
    });
    return res.data.data!;
  },

  async getProductById(id: string): Promise<ProductDto> {
    const res = await apiClient.get<ApiResponse<ProductDto>>(`/api/products/${id}`);
    return res.data.data!;
  },

  async getAllShops(pagination?: PaginationParams): Promise<PagedResult<ShopDto>> {
    const res = await apiClient.get<ApiResponse<PagedResult<ShopDto>>>('/api/shops', {
      params: pagination,
    });
    return res.data.data!;
  },

  async getShopById(id: string): Promise<ShopDto> {
    const res = await apiClient.get<ApiResponse<ShopDto>>(`/api/shops/${id}`);
    return res.data.data!;
  },

  async getShopProducts(shopId: string, categoryId?: string, sort?: string, pagination?: PaginationParams): Promise<PagedResult<ProductDto>> {
    const res = await apiClient.get<ApiResponse<PagedResult<ProductDto>>>(`/api/shops/${shopId}/products`, {
      params: { categoryId, sort, ...pagination },
    });
    return res.data.data!;
  },
};

// ==========================================
// 7. CART SERVICE
// ==========================================
export const cartService = {
  async getCart(): Promise<CartDto> {
    const res = await apiClient.get<ApiResponse<CartDto>>('/api/cart');
    return res.data.data!;
  },

  async addItem(productId: string, quantity = 1): Promise<CartDto> {
    const res = await apiClient.post<ApiResponse<CartDto>>('/api/cart/items', { productId, quantity });
    return res.data.data!;
  },

  async updateItem(cartItemId: string, quantity: number): Promise<CartDto> {
    const res = await apiClient.put<ApiResponse<CartDto>>(`/api/cart/items/${cartItemId}`, { quantity });
    return res.data.data!;
  },

  async removeItem(cartItemId: string): Promise<void> {
    await apiClient.delete(`/api/cart/items/${cartItemId}`);
  },

  async clearCart(): Promise<void> {
    await apiClient.delete('/api/cart');
  },
};

// ==========================================
// 8. ORDER SERVICE
// ==========================================
export const orderService = {
  async checkout(shippingAddress: string, voucherCode?: string): Promise<OrderDto[]> {
    const res = await apiClient.post<ApiResponse<OrderDto[]>>('/api/orders/checkout', {
      shippingAddress,
      voucherCode: voucherCode || undefined,
    });
    return res.data.data!;
  },

  async getMyOrders(status?: string, pagination?: PaginationParams): Promise<PagedResult<OrderDto>> {
    const res = await apiClient.get<ApiResponse<PagedResult<OrderDto>>>('/api/orders/my', {
      params: { status, ...pagination },
    });
    return res.data.data!;
  },

  async getById(id: string): Promise<OrderDto> {
    const res = await apiClient.get<ApiResponse<OrderDto>>(`/api/orders/${id}`);
    return res.data.data!;
  },

  async cancelOrder(id: string): Promise<void> {
    await apiClient.post(`/api/orders/${id}/cancel`);
  },
};

export const voucherService = {
  async getActive(): Promise<import('../../types').VoucherDto[]> {
    const res = await apiClient.get<ApiResponse<import('../../types').VoucherDto[]>>('/api/vouchers/active');
    return res.data.data ?? [];
  },

  async validate(code: string, orderAmount: number): Promise<import('../../types').ValidateVoucherResponse> {
    const res = await apiClient.post<ApiResponse<import('../../types').ValidateVoucherResponse>>('/api/vouchers/validate', {
      code,
      orderAmount,
    });
    return res.data.data!;
  },

  async adminGetAll(): Promise<import('../../types').VoucherDto[]> {
    const res = await apiClient.get<ApiResponse<import('../../types').VoucherDto[]>>('/api/admin/vouchers');
    return res.data.data ?? [];
  },

  async adminCreate(data: import('../../types').CreateVoucherRequest): Promise<import('../../types').VoucherDto> {
    const res = await apiClient.post<ApiResponse<import('../../types').VoucherDto>>('/api/admin/vouchers', data);
    return res.data.data!;
  },

  async adminUpdate(id: string, data: import('../../types').UpdateVoucherRequest): Promise<import('../../types').VoucherDto> {
    const res = await apiClient.put<ApiResponse<import('../../types').VoucherDto>>(`/api/admin/vouchers/${id}`, data);
    return res.data.data!;
  },

  async adminDelete(id: string): Promise<void> {
    await apiClient.delete(`/api/admin/vouchers/${id}`);
  },
};

// ==========================================
// 9. SHOP OWNER SERVICE
// ==========================================
export const shopOwnerService = {
  async createShop(data: CreateShopRequest): Promise<ShopDto> {
    const res = await apiClient.post<ApiResponse<ShopDto>>('/api/shops', data);
    return res.data.data!;
  },

  async updateShop(id: string, data: UpdateShopRequest): Promise<ShopDto> {
    const res = await apiClient.put<ApiResponse<ShopDto>>(`/api/shops/${id}`, data);
    return res.data.data!;
  },

  async createProduct(shopId: string, data: CreateProductRequest): Promise<ProductDto> {
    const res = await apiClient.post<ApiResponse<ProductDto>>(`/api/shops/${shopId}/products`, data);
    return res.data.data!;
  },

  async updateProduct(id: string, data: UpdateProductRequest): Promise<ProductDto> {
    const res = await apiClient.put<ApiResponse<ProductDto>>(`/api/products/${id}`, data);
    return res.data.data!;
  },

  async deleteProduct(id: string): Promise<void> {
    await apiClient.delete(`/api/products/${id}`);
  },

  async addProductImage(id: string, file: File): Promise<ProductImageDto> {
    const formData = new FormData();
    formData.append('file', file);
    const res = await apiClient.post<ApiResponse<ProductImageDto>>(`/api/products/${id}/images`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data!;
  },

  async deleteProductImage(id: string, imageId: string): Promise<void> {
    await apiClient.delete(`/api/products/${id}/images/${imageId}`);
  },

  async getShopOrders(status?: string, pagination?: PaginationParams): Promise<PagedResult<OrderDto>> {
    const res = await apiClient.get<ApiResponse<PagedResult<OrderDto>>>('/api/shop/orders', {
      params: { status, ...pagination },
    });
    return res.data.data!;
  },

  async confirmOrder(id: string): Promise<void> {
    await apiClient.post(`/api/orders/${id}/confirm`);
  },

  async prepareOrder(id: string): Promise<void> {
    await apiClient.post(`/api/orders/${id}/prepare`);
  },

  async readyOrder(id: string): Promise<void> {
    await apiClient.post(`/api/orders/${id}/ready`);
  },

  async getShopRevenue(from: string, to: string): Promise<RevenueDto> {
    const res = await apiClient.get<ApiResponse<RevenueDto>>('/api/shop/revenue', {
      params: { from, to },
    });
    return res.data.data!;
  },
};

// ==========================================
// 10. SHIPPER SERVICE
// ==========================================
export const shipperService = {
  async getProfile(): Promise<ShipperProfileDto | null> {
    const res = await apiClient.get<ApiResponse<ShipperProfileDto>>('/api/shipper/profile');
    return res.data.data ?? null;
  },

  async updateProfile(data: UpdateShipperProfileRequest): Promise<ShipperProfileDto> {
    const res = await apiClient.put<ApiResponse<ShipperProfileDto>>('/api/shipper/profile', data);
    return res.data.data!;
  },

  async getAvailableOrders(pagination?: PaginationParams): Promise<PagedResult<OrderDto>> {
    const res = await apiClient.get<ApiResponse<PagedResult<OrderDto>>>('/api/shipper/orders/available', {
      params: pagination,
    });
    return res.data.data!;
  },

  async getMyOrders(status?: string, pagination?: PaginationParams): Promise<PagedResult<OrderDto>> {
    const res = await apiClient.get<ApiResponse<PagedResult<OrderDto>>>('/api/shipper/orders/my', {
      params: { status, ...pagination },
    });
    return res.data.data!;
  },

  async claimOrder(id: string): Promise<void> {
    await apiClient.post(`/api/shipper/orders/${id}/claim`);
  },

  async pickupOrder(id: string): Promise<void> {
    await apiClient.post(`/api/shipper/orders/${id}/pickup`);
  },

  async deliverOrder(id: string): Promise<void> {
    await apiClient.post(`/api/shipper/orders/${id}/deliver`);
  },

  async getShipperRevenue(from: string, to: string): Promise<RevenueDto> {
    const res = await apiClient.get<ApiResponse<RevenueDto>>('/api/shipper/revenue', {
      params: { from, to },
    });
    return res.data.data!;
  },
};

// ==========================================
// 11. ADMIN SERVICE
// ==========================================
export const adminService = {
  async getUsers(pagination?: PaginationParams): Promise<PagedResult<UserDto>> {
    const res = await apiClient.get<ApiResponse<PagedResult<UserDto>>>('/api/admin/users', {
      params: pagination,
    });
    return res.data.data!;
  },

  async getUser(id: string): Promise<UserDto> {
    const res = await apiClient.get<ApiResponse<UserDto>>(`/api/admin/users/${id}`);
    return res.data.data!;
  },

  async updateUser(id: string, data: AdminUpdateUserRequest): Promise<UserDto> {
    const res = await apiClient.put<ApiResponse<UserDto>>(`/api/admin/users/${id}`, data);
    return res.data.data!;
  },

  async deleteUser(id: string): Promise<void> {
    await apiClient.delete(`/api/admin/users/${id}`);
  },

  async getPosts(pagination?: PaginationParams): Promise<PagedResult<PostDto>> {
    const res = await apiClient.get<ApiResponse<PagedResult<PostDto>>>('/api/admin/posts', {
      params: pagination,
    });
    return res.data.data!;
  },

  async deletePost(id: string): Promise<void> {
    await apiClient.delete(`/api/admin/posts/${id}`);
  },

  async getShops(pagination?: PaginationParams): Promise<PagedResult<ShopDto>> {
    const res = await apiClient.get<ApiResponse<PagedResult<ShopDto>>>('/api/admin/shops', {
      params: pagination,
    });
    return res.data.data!;
  },

  async getAllOrders(status?: string, pagination?: PaginationParams): Promise<PagedResult<OrderDto>> {
    const res = await apiClient.get<ApiResponse<PagedResult<OrderDto>>>('/api/admin/orders', {
      params: { status, ...pagination },
    });
    return res.data.data!;
  },

  async getRevenue(from: string, to: string): Promise<RevenueDto> {
    const res = await apiClient.get<ApiResponse<RevenueDto>>('/api/admin/revenue', {
      params: { from, to },
    });
    return res.data.data!;
  },

  async createCategory(data: CreateCategoryRequest): Promise<CategoryDto> {
    const res = await apiClient.post<ApiResponse<CategoryDto>>('/api/admin/categories', data);
    return res.data.data!;
  },

  async updateCategory(id: string, data: UpdateCategoryRequest): Promise<CategoryDto> {
    const res = await apiClient.put<ApiResponse<CategoryDto>>(`/api/admin/categories/${id}`, data);
    return res.data.data!;
  },

  async deleteCategory(id: string): Promise<void> {
    await apiClient.delete(`/api/admin/categories/${id}`);
  },
};

// ==========================================
// 12. CHAT SERVICE
// ==========================================
export const chatService = {
  async getConversations(pagination?: PaginationParams): Promise<PagedResult<ConversationDto>> {
    const res = await apiClient.get<ApiResponse<PagedResult<ConversationDto>>>('/api/conversations', {
      params: pagination,
    });
    return res.data.data!;
  },

  async getOrCreateConversation(participantIdOrUsername: string): Promise<ConversationDto> {
    const isGuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(participantIdOrUsername.trim());
    const payload = isGuid
      ? { participantId: participantIdOrUsername.trim() }
      : { username: participantIdOrUsername.trim().replace(/^@/, '') };
    const res = await apiClient.post<ApiResponse<ConversationDto>>('/api/conversations', payload);
    return res.data.data!;
  },

  async getMessages(conversationId: string, pagination?: PaginationParams): Promise<PagedResult<MessageDto>> {
    const res = await apiClient.get<ApiResponse<PagedResult<MessageDto>>>(`/api/conversations/${conversationId}/messages`, {
      params: pagination,
    });
    return res.data.data!;
  },

  async sendMessage(conversationId: string, data: SendMessageRequest): Promise<MessageDto> {
    const res = await apiClient.post<ApiResponse<MessageDto>>(`/api/conversations/${conversationId}/messages`, data);
    return res.data.data!;
  },

  async editMessage(conversationId: string, messageId: string, data: EditMessageRequest): Promise<MessageDto> {
    const res = await apiClient.put<ApiResponse<MessageDto>>(`/api/conversations/${conversationId}/messages/${messageId}`, data);
    return res.data.data!;
  },

  async deleteMessage(conversationId: string, messageId: string): Promise<MessageDeletedDto> {
    const res = await apiClient.delete<ApiResponse<MessageDeletedDto>>(`/api/conversations/${conversationId}/messages/${messageId}`);
    return res.data.data!;
  },

  async getConversation(id: string): Promise<ConversationDto> {
    const res = await apiClient.get<ApiResponse<ConversationDto>>(`/api/conversations/${id}`);
    return res.data.data!;
  },

  async createGroup(data: CreateGroupConversationRequest): Promise<ConversationDto> {
    const res = await apiClient.post<ApiResponse<ConversationDto>>('/api/conversations/groups', data);
    return res.data.data!;
  },

  async updateGroupSettings(conversationId: string, data: UpdateGroupSettingsRequest): Promise<GroupEventDto> {
    const res = await apiClient.put<ApiResponse<GroupEventDto>>(`/api/conversations/${conversationId}/group`, data);
    return res.data.data!;
  },

  async updateGroupAvatar(conversationId: string, file: File | Blob): Promise<GroupEventDto> {
    const formData = new FormData();
    formData.append('file', file);
    const res = await apiClient.post<ApiResponse<GroupEventDto>>(`/api/conversations/${conversationId}/avatar`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data!;
  },

  async addMembers(conversationId: string, data: AddGroupMembersRequest): Promise<GroupEventDto> {
    const res = await apiClient.post<ApiResponse<GroupEventDto>>(`/api/conversations/${conversationId}/members`, data);
    return res.data.data!;
  },

  async removeMember(conversationId: string, memberUserId: string): Promise<GroupEventDto> {
    const res = await apiClient.delete<ApiResponse<GroupEventDto>>(`/api/conversations/${conversationId}/members/${memberUserId}`);
    return res.data.data!;
  },

  async updateMemberRole(conversationId: string, memberUserId: string, data: UpdateMemberRoleRequest): Promise<GroupEventDto> {
    const res = await apiClient.put<ApiResponse<GroupEventDto>>(`/api/conversations/${conversationId}/members/${memberUserId}/role`, data);
    return res.data.data!;
  },

  async updateNickname(conversationId: string, memberUserId: string, data: UpdateNicknameRequest): Promise<GroupEventDto> {
    const res = await apiClient.put<ApiResponse<GroupEventDto>>(`/api/conversations/${conversationId}/members/${memberUserId}/nickname`, data);
    return res.data.data!;
  },

  async transferOwnership(conversationId: string, data: TransferOwnershipRequest): Promise<GroupEventDto> {
    const res = await apiClient.post<ApiResponse<GroupEventDto>>(`/api/conversations/${conversationId}/transfer-owner`, data);
    return res.data.data!;
  },

  async leaveGroup(conversationId: string, data?: LeaveGroupRequest): Promise<GroupEventDto> {
    const res = await apiClient.post<ApiResponse<GroupEventDto>>(`/api/conversations/${conversationId}/leave`, data ?? {});
    return res.data.data!;
  },

  async disbandGroup(conversationId: string): Promise<GroupEventDto> {
    const res = await apiClient.delete<ApiResponse<GroupEventDto>>(`/api/conversations/${conversationId}/disband`);
    return res.data.data!;
  },

  async muteConversation(conversationId: string, data: MuteConversationRequest): Promise<string | null> {
    const res = await apiClient.put<ApiResponse<string | null>>(`/api/conversations/${conversationId}/mute`, data);
    return res.data.data ?? null;
  },

  async resetInviteLink(conversationId: string): Promise<{ inviteCode: string }> {
    const res = await apiClient.post<ApiResponse<{ inviteCode: string }>>(`/api/conversations/${conversationId}/invite-link/reset`);
    return res.data.data!;
  },

  async getInvitePreview(inviteCode: string): Promise<GroupInvitePreviewDto> {
    const res = await apiClient.get<ApiResponse<GroupInvitePreviewDto>>(`/api/conversations/invite/${encodeURIComponent(inviteCode)}`);
    return res.data.data!;
  },

  async joinByInvite(inviteCode: string): Promise<GroupEventDto> {
    const res = await apiClient.post<ApiResponse<GroupEventDto>>(`/api/conversations/invite/${encodeURIComponent(inviteCode)}/join`);
    return res.data.data!;
  },

  async getJoinRequests(conversationId: string): Promise<GroupJoinRequestDto[]> {
    const res = await apiClient.get<ApiResponse<GroupJoinRequestDto[]>>(`/api/conversations/${conversationId}/join-requests`);
    return res.data.data ?? [];
  },

  async reviewJoinRequest(conversationId: string, requestId: string, data: ReviewJoinRequestDto): Promise<GroupEventDto> {
    const res = await apiClient.post<ApiResponse<GroupEventDto>>(`/api/conversations/${conversationId}/join-requests/${requestId}/review`, data);
    return res.data.data!;
  },

  async sendMediaMessage(
    conversationId: string,
    files: File[],
    extra?: {
      content?: string;
      replyToMessageId?: string;
      clientMessageId?: string;
      mentionedUserIds?: string[];
      mentionAll?: boolean;
    },
    onUploadProgress?: (progressEvent: any) => void
  ): Promise<MessageDto> {
    const formData = new FormData();
    for (const file of files) {
      formData.append('files', file);
    }
    if (extra?.content) formData.append('content', extra.content);
    if (extra?.replyToMessageId) formData.append('replyToMessageId', extra.replyToMessageId);
    if (extra?.clientMessageId) formData.append('clientMessageId', extra.clientMessageId);
    if (extra?.mentionedUserIds && extra.mentionedUserIds.length > 0) {
      for (const uid of extra.mentionedUserIds) {
        formData.append('mentionedUserIds', uid);
      }
    }
    if (extra?.mentionAll) formData.append('mentionAll', 'true');

    const res = await apiClient.post<ApiResponse<MessageDto>>(`/api/conversations/${conversationId}/messages/media`, formData, {
      onUploadProgress,
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data!;
  },

  async sendVoiceMessage(
    conversationId: string,
    audio: Blob | File,
    extra?: {
      durationSeconds?: number;
      waveformJson?: string;
      replyToMessageId?: string;
      clientMessageId?: string;
    },
    onUploadProgress?: (progressEvent: any) => void
  ): Promise<MessageDto> {
    const formData = new FormData();
    let fileName = 'voice.webm';
    if (audio instanceof File && audio.name) {
      fileName = audio.name;
    } else if (audio.type) {
      const lower = audio.type.toLowerCase();
      if (lower.includes('mp4') || lower.includes('m4a') || lower.includes('aac')) {
        fileName = 'voice.m4a';
      } else if (lower.includes('ogg')) {
        fileName = 'voice.ogg';
      } else if (lower.includes('wav')) {
        fileName = 'voice.wav';
      } else if (lower.includes('mp3') || lower.includes('mpeg')) {
        fileName = 'voice.mp3';
      }
    }
    formData.append('audio', audio, fileName);
    if (extra?.durationSeconds != null) formData.append('durationSeconds', String(extra.durationSeconds));
    if (extra?.waveformJson) formData.append('waveformJson', extra.waveformJson);
    if (extra?.replyToMessageId) formData.append('replyToMessageId', extra.replyToMessageId);
    if (extra?.clientMessageId) formData.append('clientMessageId', extra.clientMessageId);

    const res = await apiClient.post<ApiResponse<MessageDto>>(`/api/conversations/${conversationId}/messages/voice`, formData, {
      onUploadProgress,
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data!;
  },

  async getPinnedMessages(conversationId: string): Promise<MessageDto[]> {
    const res = await apiClient.get<ApiResponse<MessageDto[]>>(`/api/conversations/${conversationId}/pinned-messages`);
    return res.data.data ?? [];
  },

  async pinMessage(conversationId: string, messageId: string): Promise<MessagePinEventDto> {
    const res = await apiClient.post<ApiResponse<MessagePinEventDto>>(`/api/conversations/${conversationId}/messages/${messageId}/pin`);
    return res.data.data!;
  },

  async unpinMessage(conversationId: string, messageId: string): Promise<MessagePinEventDto> {
    const res = await apiClient.delete<ApiResponse<MessagePinEventDto>>(`/api/conversations/${conversationId}/messages/${messageId}/pin`);
    return res.data.data!;
  },

  async toggleReaction(conversationId: string, messageId: string, data: ToggleReactionRequest): Promise<MessageReactionEventDto> {
    const res = await apiClient.post<ApiResponse<MessageReactionEventDto>>(`/api/conversations/${conversationId}/messages/${messageId}/reactions`, data);
    return res.data.data!;
  },

  async createPoll(conversationId: string, data: CreatePollRequest): Promise<MessageDto> {
    const res = await apiClient.post<ApiResponse<MessageDto>>(`/api/conversations/${conversationId}/polls`, data);
    return res.data.data!;
  },

  async votePoll(conversationId: string, pollId: string, data: VotePollRequest): Promise<PollUpdatedEventDto> {
    const res = await apiClient.post<ApiResponse<PollUpdatedEventDto>>(`/api/conversations/${conversationId}/polls/${pollId}/vote`, data);
    return res.data.data!;
  },

  async closePoll(conversationId: string, pollId: string): Promise<PollUpdatedEventDto> {
    const res = await apiClient.post<ApiResponse<PollUpdatedEventDto>>(`/api/conversations/${conversationId}/polls/${pollId}/close`);
    return res.data.data!;
  },

  async getPoll(conversationId: string, pollId: string): Promise<ChatPollDto> {
    const res = await apiClient.get<ApiResponse<ChatPollDto>>(`/api/conversations/${conversationId}/polls/${pollId}`);
    return res.data.data!;
  },

  async markRead(conversationId: string, data: MarkReadRequest): Promise<MessageReadDto> {
    const res = await apiClient.post<ApiResponse<MessageReadDto>>(`/api/conversations/${conversationId}/read`, data);
    return res.data.data!;
  },
};

// ==========================================
// 12.1 PRESENCE SERVICE
// ==========================================
export const presenceService = {
  async getOnlineFriends(): Promise<OnlineFriendDto[]> {
    const res = await apiClient.get<ApiResponse<OnlineFriendDto[]>>('/api/presence/online-friends');
    return res.data.data ?? [];
  },

  async getBatchPresence(userIds: string[]): Promise<UserPresenceStatusDto[]> {
    if (!userIds || userIds.length === 0) return [];
    const res = await apiClient.post<ApiResponse<UserPresenceStatusDto[]>>('/api/presence/batch', { userIds });
    return res.data.data ?? [];
  },
};

// ==========================================
// 13. NOTIFICATIONS SERVICE
// ==========================================
export const notificationService = {
  async getAll(pagination?: PaginationParams): Promise<PagedResult<NotificationDto>> {
    const res = await apiClient.get<ApiResponse<PagedResult<NotificationDto>>>('/api/notifications', {
      params: pagination,
    });
    return res.data.data!;
  },

  async getUnreadCount(): Promise<number> {
    const res = await apiClient.get<ApiResponse<NotificationCountDto>>('/api/notifications/unread-count');
    return res.data.data?.unreadCount ?? 0;
  },

  async markAsRead(id: string): Promise<NotificationDto> {
    const res = await apiClient.post<ApiResponse<NotificationDto>>(`/api/notifications/${id}/read`);
    return res.data.data!;
  },

  async markAllAsRead(): Promise<void> {
    await apiClient.post('/api/notifications/read-all');
  },
};

// ==========================================
// 14. CHATBOT SERVICE
// ==========================================
export const chatbotService = {
  async chat(message: string): Promise<ChatbotResponse> {
    const res = await apiClient.post<ApiResponse<ChatbotResponse>>('/api/chatbot/chat', { message });
    return res.data.data!;
  },

  async clearSession(): Promise<void> {
    await apiClient.delete('/api/chatbot/session');
  },

  async checkHealth(): Promise<{ available: boolean; service: string }> {
    const res = await apiClient.get<ApiResponse<{ available: boolean; service: string }>>('/api/chatbot/health');
    return res.data.data!;
  },
};

// ==========================================
// 15. UNIFIED SEARCH SERVICE
// ==========================================
export const searchService = {
  async unifiedSearch(params: UnifiedSearchParams): Promise<UnifiedSearchResponse> {
    const res = await apiClient.get<ApiResponse<UnifiedSearchResponse>>('/api/search', {
      params,
    });
    return res.data.data!;
  },

  async getSuggestions(q: string): Promise<SearchSuggestionsResponse> {
    const res = await apiClient.get<ApiResponse<SearchSuggestionsResponse>>('/api/search/suggestions', {
      params: { q },
    });
    return res.data.data!;
  },
};

// ==========================================
// 16. FRIENDS SERVICE
// ==========================================
export const friendsService = {
  async sendRequest(targetUserId: string): Promise<FriendRequestDto | void> {
    const res = await apiClient.post<ApiResponse<FriendRequestDto>>(`/api/friends/request/${encodeURIComponent(targetUserId)}`);
    return res.data.data;
  },

  async acceptRequest(friendshipId: string): Promise<FriendRequestDto | void> {
    const res = await apiClient.post<ApiResponse<FriendRequestDto>>(`/api/friends/requests/${encodeURIComponent(friendshipId)}/accept`);
    return res.data.data;
  },

  async rejectRequest(friendshipId: string): Promise<void> {
    await apiClient.post(`/api/friends/requests/${encodeURIComponent(friendshipId)}/reject`);
  },

  async cancelRequest(targetUserId: string): Promise<void> {
    await apiClient.delete(`/api/friends/request/${encodeURIComponent(targetUserId)}`);
  },

  async unfriend(friendUserId: string): Promise<void> {
    await apiClient.delete(`/api/friends/${encodeURIComponent(friendUserId)}`);
  },

  async getFriends(params?: { userId?: string } & PaginationParams): Promise<PagedResult<FriendDto>> {
    const res = await apiClient.get<ApiResponse<PagedResult<FriendDto>>>('/api/friends', {
      params,
    });
    return res.data.data!;
  },

  async getIncomingRequests(pagination?: PaginationParams): Promise<PagedResult<FriendRequestDto>> {
    const res = await apiClient.get<ApiResponse<PagedResult<FriendRequestDto>>>('/api/friends/requests/incoming', {
      params: pagination,
    });
    return res.data.data!;
  },

  async getOutgoingRequests(pagination?: PaginationParams): Promise<PagedResult<FriendRequestDto>> {
    const res = await apiClient.get<ApiResponse<PagedResult<FriendRequestDto>>>('/api/friends/requests/outgoing', {
      params: pagination,
    });
    return res.data.data!;
  },
};

// ==========================================
// 17. AUTO-REPLY SERVICE
// ==========================================
export const autoReplyService = {
  async getSettings(): Promise<AutoReplySettings> {
    const res = await apiClient.get<ApiResponse<AutoReplySettings>>('/api/users/me/auto-reply');
    return res.data.data!;
  },

  async updateSettings(data: AutoReplySettings): Promise<AutoReplySettings> {
    const res = await apiClient.put<ApiResponse<AutoReplySettings>>('/api/users/me/auto-reply', data);
    return res.data.data!;
  },
};
