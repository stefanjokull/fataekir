import { createContext, useContext, useState, ReactNode } from "react";

interface UserDetailContextType {
  selectedUserId: string | null;
  isOpen: boolean;
  openUserDetail: (userId: string) => void;
  closeUserDetail: () => void;
}

const UserDetailContext = createContext<UserDetailContextType | undefined>(undefined);

export function UserDetailProvider({ children }: { children: ReactNode }) {
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const openUserDetail = (userId: string) => {
    setSelectedUserId(userId);
    setIsOpen(true);
  };

  const closeUserDetail = () => {
    setIsOpen(false);
    setSelectedUserId(null);
  };

  return (
    <UserDetailContext.Provider value={{
      selectedUserId,
      isOpen,
      openUserDetail,
      closeUserDetail
    }}>
      {children}
    </UserDetailContext.Provider>
  );
}

export function useUserDetail() {
  const context = useContext(UserDetailContext);
  if (context === undefined) {
    throw new Error("useUserDetail must be used within a UserDetailProvider");
  }
  return context;
}