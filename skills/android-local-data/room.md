# Room Database

> **When to read:** Any task involving `Room`, `Entity`, `DAO`, `@Query`, `@Insert`, `@Delete`, `@Transaction`, `@TypeConverter`, `Migration`, `database`, `sqlite`, `cache`, `relational data`.

---

## Entity — Table Definition

```kotlin
@Entity(tableName = "streaming_content")
data class StreamingContentEntity(
    @PrimaryKey
    val id: String,
    val title: String,
    val thumbnailUrl: String?,
    val viewCount: Int = 0,
    @ColumnInfo(name = "created_at")
    val createdAt: Long = System.currentTimeMillis(),
)
```

### Entity Rules

| Rule | Detail |
|------|--------|
| `@PrimaryKey` | Always define a primary key — prefer `String` UUID or server-assigned ID |
| `@ColumnInfo(name = "snake_case")` | Use when Kotlin field name differs from desired column name |
| All fields `val` | Entities are data holders — immutable |
| No business logic | Entity is pure data, no computed properties |
| Separate from Domain | Never use Entity directly in ViewModel or UI |

---

## DAO — Data Access Object

```kotlin
@Dao
interface StreamingContentDao {

    // ── Observe (Flow) ────────────────────────────────────────
    @Query("SELECT * FROM streaming_content ORDER BY created_at DESC")
    fun observeAll(): Flow<List<StreamingContentEntity>>

    @Query("SELECT * FROM streaming_content WHERE title LIKE '%' || :query || '%'")
    fun search(query: String): Flow<List<StreamingContentEntity>>

    @Query("SELECT * FROM streaming_content WHERE id = :id")
    fun observeById(id: String): Flow<StreamingContentEntity?>

    // ── One-shot (suspend) ────────────────────────────────────
    @Query("SELECT * FROM streaming_content WHERE id = :id")
    suspend fun getById(id: String): StreamingContentEntity?

    @Query("SELECT COUNT(*) FROM streaming_content")
    suspend fun count(): Int

    // ── Write ─────────────────────────────────────────────────
    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(item: StreamingContentEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAll(items: List<StreamingContentEntity>)

    @Update
    suspend fun update(item: StreamingContentEntity)

    @Delete
    suspend fun delete(item: StreamingContentEntity)

    @Query("DELETE FROM streaming_content WHERE id = :id")
    suspend fun deleteById(id: String)

    @Query("DELETE FROM streaming_content")
    suspend fun deleteAll()

    // ── Transaction — atomic multi-step ───────────────────────
    @Transaction
    suspend fun replaceAll(items: List<StreamingContentEntity>) {
        deleteAll()
        insertAll(items)
    }
}
```

### DAO Rules

| ❌ NEVER | ✅ ALWAYS | Why |
|----------|----------|-----|
| `fun getAll(): List<T>` (blocking) | `fun observeAll(): Flow<T>` or `suspend fun` | Blocking = ANR |
| Raw SQL without `@Query` annotation | Use Room's query DSL | Type-safe, compile-time validated |
| `OnConflictStrategy.ABORT` for cache inserts | `OnConflictStrategy.REPLACE` | Cache always wants latest data |
| Multi-step writes without `@Transaction` | Wrap in `@Transaction` | Partial writes = corrupted state |

---

## Database Setup

```kotlin
@Database(
    entities = [
        StreamingContentEntity::class,
        ChatMessageEntity::class,
    ],
    version = 2,
    exportSchema = true,   // generates schema JSON for migration tracking
)
@TypeConverters(AppTypeConverters::class)
abstract class AppDatabase : RoomDatabase() {
    abstract fun streamingContentDao(): StreamingContentDao
    abstract fun chatMessageDao(): ChatMessageDao
}
```

### Hilt Module

```kotlin
@Module
@InstallIn(SingletonComponent::class)
object DatabaseModule {

    @Singleton
    @Provides
    fun provideDatabase(@ApplicationContext context: Context): AppDatabase {
        return Room.databaseBuilder(
            context,
            AppDatabase::class.java,
            "app_database",
        )
            .addMigrations(MIGRATION_1_2)          // explicit migration
            // .fallbackToDestructiveMigration()   // DEV ONLY — wipes data
            .build()
    }

    @Provides
    fun provideContentDao(db: AppDatabase): StreamingContentDao = db.streamingContentDao()

    @Provides
    fun provideChatDao(db: AppDatabase): ChatMessageDao = db.chatMessageDao()
}
```

---

## Migration

```kotlin
// NEVER use fallbackToDestructiveMigration() in production — it wipes all user data

val MIGRATION_1_2 = object : Migration(1, 2) {
    override fun migrate(db: SupportSQLiteDatabase) {
        // Add new column with default
        db.execSQL(
            "ALTER TABLE streaming_content ADD COLUMN is_favorite INTEGER NOT NULL DEFAULT 0"
        )
    }
}

val MIGRATION_2_3 = object : Migration(2, 3) {
    override fun migrate(db: SupportSQLiteDatabase) {
        // Create new table
        db.execSQL(
            """
            CREATE TABLE IF NOT EXISTS user_favorites (
                id TEXT NOT NULL PRIMARY KEY,
                content_id TEXT NOT NULL,
                saved_at INTEGER NOT NULL
            )
            """.trimIndent()
        )
    }
}
```

### Migration Rules

| Rule | Detail |
|------|--------|
| Always increment `version` | On any schema change — no exceptions |
| `exportSchema = true` | Saves JSON schema file — commit to version control |
| Test migrations | Use `MigrationTestHelper` in `androidTest` |
| Never rename columns | SQLite doesn't support rename — create new table, copy, drop old |

---

## TypeConverter — Custom Types

```kotlin
// Convert between DB-storable types and Kotlin types
class AppTypeConverters {

    @TypeConverter
    fun fromStringList(value: String?): List<String>? =
        value?.split(",")?.filter { it.isNotBlank() }

    @TypeConverter
    fun toStringList(list: List<String>?): String? =
        list?.joinToString(",")

    @TypeConverter
    fun fromTimestamp(value: Long?): Date? =
        value?.let { Date(it) }

    @TypeConverter
    fun toTimestamp(date: Date?): Long? =
        date?.time
}

// Register in @Database
@TypeConverters(AppTypeConverters::class)
abstract class AppDatabase : RoomDatabase()
```

---

## Relations — One-to-Many

```kotlin
// Parent entity
@Entity(tableName = "users")
data class UserEntity(
    @PrimaryKey val id: String,
    val name: String,
)

// Child entity with foreign key
@Entity(
    tableName = "posts",
    foreignKeys = [
        ForeignKey(
            entity = UserEntity::class,
            parentColumns = ["id"],
            childColumns = ["user_id"],
            onDelete = ForeignKey.CASCADE,
        )
    ],
    indices = [Index("user_id")],   // index FK for performance
)
data class PostEntity(
    @PrimaryKey val id: String,
    @ColumnInfo(name = "user_id") val userId: String,
    val content: String,
)

// Relation data class
data class UserWithPosts(
    @Embedded val user: UserEntity,
    @Relation(
        parentColumn = "id",
        entityColumn = "user_id",
    )
    val posts: List<PostEntity>,
)

// DAO query — must use @Transaction for relations
@Transaction
@Query("SELECT * FROM users WHERE id = :userId")
fun observeUserWithPosts(userId: String): Flow<UserWithPosts?>
```

---

## Mapper Pattern — Entity ↔ Domain

```kotlin
// Entity → Domain (for ViewModel / UI)
fun StreamingContentEntity.toDomain(): StreamingContent = StreamingContent(
    id = id,
    title = title,
    thumbnailUrl = thumbnailUrl,
    viewCount = viewCount,
)

// Domain → Entity (for saving to DB)
fun StreamingContent.toEntity(): StreamingContentEntity = StreamingContentEntity(
    id = id,
    title = title,
    thumbnailUrl = thumbnailUrl,
    viewCount = viewCount,
)

// Network DTO → Entity (for caching API response)
fun StreamingContentDto.toEntity(): StreamingContentEntity = StreamingContentEntity(
    id = id,
    title = title,
    thumbnailUrl = thumbnail,
    viewCount = views ?: 0,
)
```

---

## Anti-Patterns

| ❌ NEVER | ✅ ALWAYS | Why |
|----------|----------|-----|
| `@Query` result without Flow/suspend on Main thread | `Flow<T>` for observable, `suspend` for one-shot | Blocking DB call = ANR |
| Entity == Domain model | Separate Entity, Domain, UiModel layers | Coupling breaks clean architecture |
| `var` fields in Entity | `val` only | Entities are immutable snapshots |
| JSON string column for list | `@TypeConverter` or normalized table | Unqueryable, fragile |
| Delete + insert without `@Transaction` | Always `@Transaction` for multi-step writes | Partial failure = corrupt data |
| No index on frequently queried columns | `@Index` on foreign keys and filter columns | Full table scan = slow |
| `fallbackToDestructiveMigration()` in release | Explicit `Migration` objects | Wipes all user data on update |
