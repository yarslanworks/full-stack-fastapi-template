import uuid

from fastapi import HTTPException
from sqlmodel import Session

from app.core.security import verify_password
from app.models import (
    Message,
    UpdatePassword,
    User,
    UserCreate,
    UserPublic,
    UserRegister,
    UsersPublic,
    UserUpdate,
    UserUpdateMe,
)
from app.repositories.user_repository import user_repository


class UserService:
    @staticmethod
    def authenticate(session: Session, email: str, password: str) -> User | None:
        return user_repository.authenticate(
            session=session, email=email, password=password
        )

    @staticmethod
    def create_user(session: Session, user_create: UserCreate) -> User:
        return user_repository.create_user(session=session, user_create=user_create)

    @staticmethod
    def update_user(session: Session, db_user: User, user_in: UserUpdate) -> User:
        return user_repository.update_user(
            session=session, db_user=db_user, user_in=user_in
        )

    @staticmethod
    def get_user_by_email(session: Session, email: str) -> User | None:
        return user_repository.get_by_email(session=session, email=email)

    @staticmethod
    def get_users(session: Session, skip: int = 0, limit: int = 100) -> UsersPublic:
        count = user_repository.count_all(session)
        users = user_repository.list_all(session, skip=skip, limit=limit)
        return UsersPublic(
            data=[UserPublic.model_validate(user) for user in users],
            count=count,
        )

    @staticmethod
    def get_user_by_id(
        session: Session, current_user: User, user_id: uuid.UUID
    ) -> User:
        user = user_repository.get_by_id(session, user_id)
        if user == current_user:
            return user
        if not current_user.is_superuser:
            raise HTTPException(
                status_code=403,
                detail="The user doesn't have enough privileges",
            )
        if user is None:
            raise HTTPException(status_code=404, detail="User not found")
        return user

    @staticmethod
    def update_user_me(
        session: Session, current_user: User, user_in: UserUpdateMe
    ) -> User:
        if user_in.email:
            existing_user = user_repository.get_by_email(
                session=session, email=user_in.email
            )
            if existing_user and existing_user.id != current_user.id:
                raise HTTPException(
                    status_code=409, detail="User with this email already exists"
                )
        return user_repository.update_me(
            session=session, db_user=current_user, user_in=user_in
        )

    @staticmethod
    def update_password_me(
        session: Session, current_user: User, body: UpdatePassword
    ) -> Message:
        verified, _ = verify_password(
            body.current_password, current_user.hashed_password
        )
        if not verified:
            raise HTTPException(status_code=400, detail="Incorrect password")
        if body.current_password == body.new_password:
            raise HTTPException(
                status_code=400,
                detail="New password cannot be the same as the current one",
            )
        user_repository.update_user(
            session=session,
            db_user=current_user,
            user_in=UserUpdate(password=body.new_password),
        )
        return Message(message="Password updated successfully")

    @staticmethod
    def delete_user_me(session: Session, current_user: User) -> Message:
        if current_user.is_superuser:
            raise HTTPException(
                status_code=403,
                detail="Super users are not allowed to delete themselves",
            )
        user_repository.delete(session=session, db_obj=current_user)
        return Message(message="User deleted successfully")

    @staticmethod
    def register_user(session: Session, user_in: UserRegister) -> User:
        user = user_repository.get_by_email(session=session, email=user_in.email)
        if user:
            raise HTTPException(
                status_code=400,
                detail="The user with this email already exists in the system",
            )
        user_create = UserCreate.model_validate(user_in, update={"is_active": False})
        return user_repository.create_user(session=session, user_create=user_create)

    @staticmethod
    def update_user_by_id(
        session: Session, user_id: uuid.UUID, user_in: UserUpdate
    ) -> User:
        db_user = user_repository.get_by_id(session, user_id)
        if not db_user:
            raise HTTPException(
                status_code=404,
                detail="The user with this id does not exist in the system",
            )
        if user_in.email:
            existing_user = user_repository.get_by_email(
                session=session, email=user_in.email
            )
            if existing_user and existing_user.id != user_id:
                raise HTTPException(
                    status_code=409, detail="User with this email already exists"
                )
        return user_repository.update_user(
            session=session, db_user=db_user, user_in=user_in
        )

    @staticmethod
    def delete_user_by_id(
        session: Session, current_user: User, user_id: uuid.UUID
    ) -> Message:
        user = user_repository.get_by_id(session, user_id)
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        if user == current_user:
            raise HTTPException(
                status_code=403,
                detail="Super users are not allowed to delete themselves",
            )
        user_repository.delete_user_and_items(session=session, db_user=user)
        return Message(message="User deleted successfully")
