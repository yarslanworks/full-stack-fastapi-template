from sqlmodel import Session, col, delete, select

from app.core.security import get_password_hash, verify_password
from app.models import Item, User, UserCreate, UserUpdate, UserUpdateMe
from app.repositories.base_repository import BaseRepository


class UserRepositoryClass(BaseRepository[User, UserCreate, UserUpdate]):
    def __init__(self) -> None:
        super().__init__(User)

    def get_by_email(self, session: Session, email: str) -> User | None:
        statement = select(User).where(User.email == email)
        return session.exec(statement).first()

    def create_user(self, session: Session, user_create: UserCreate) -> User:
        db_obj = User.model_validate(
            user_create,
            update={"hashed_password": get_password_hash(user_create.password)},
        )
        session.add(db_obj)
        session.commit()
        session.refresh(db_obj)
        return db_obj

    def update_user(self, session: Session, db_user: User, user_in: UserUpdate) -> User:
        user_data = user_in.model_dump(exclude_unset=True)
        extra_data = {}
        if "password" in user_data:
            password = user_data["password"]
            hashed_password = get_password_hash(password)
            extra_data["hashed_password"] = hashed_password
        db_user.sqlmodel_update(user_data, update=extra_data)
        session.add(db_user)
        session.commit()
        session.refresh(db_user)
        return db_user

    def update_me(self, session: Session, db_user: User, user_in: UserUpdateMe) -> User:
        user_data = user_in.model_dump(exclude_unset=True)
        db_user.sqlmodel_update(user_data)
        session.add(db_user)
        session.commit()
        session.refresh(db_user)
        return db_user

    def delete_user_and_items(self, session: Session, db_user: User) -> None:
        statement = delete(Item).where(col(Item.owner_id) == db_user.id)
        session.exec(statement)
        session.delete(db_user)
        session.commit()

    # Dummy hash to use for timing attack prevention when user is not found
    DUMMY_HASH = "$argon2id$v=19$m=65536,t=3,p=4$MjQyZWE1MzBjYjJlZTI0Yw$YTU4NGM5ZTZmYjE2NzZlZjY0ZWY3ZGRkY2U2OWFjNjk"

    def authenticate(self, session: Session, email: str, password: str) -> User | None:
        db_user = self.get_by_email(session=session, email=email)
        if not db_user:
            verify_password(password, self.DUMMY_HASH)
            return None
        verified, updated_password_hash = verify_password(
            password, db_user.hashed_password
        )
        if not verified:
            return None
        if updated_password_hash:
            db_user.hashed_password = updated_password_hash
            session.add(db_user)
            session.commit()
            session.refresh(db_user)
        return db_user


user_repository = UserRepositoryClass()
