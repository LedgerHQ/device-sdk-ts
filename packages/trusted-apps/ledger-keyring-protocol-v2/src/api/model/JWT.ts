export type JWT = {
  access_token: string;
  permissions: {
    [rootId: string]: {
      [path: string]: string[];
    };
  };
};
