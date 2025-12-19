export interface ApiUser {
  id: string;
  email: string;
}

export interface ApiAuthResponse {
  accessToken: string;
  user: ApiUser;
}

export interface ApiList {
  id: string;
  title: string;
  isTemplate: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ApiListItem {
  id: string;
  listId: string;
  text: string;
  count: number;
  isChecked: boolean;
  createdAt: string;
  updatedAt: string;
}
