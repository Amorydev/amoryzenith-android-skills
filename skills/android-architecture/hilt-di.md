# Hilt Dependency Injection

```kotlin
// ── Module ──────────────────────────────
@Module
@InstallIn(SingletonComponent::class)
object FeatureModule {
    @Singleton
    @Provides
    fun provideRepository(api: Api, dao: Dao): Repository = RepositoryImpl(api, dao)
}

// ── ViewModel ───────────────────────────
@HiltViewModel
class FeatureVM @Inject constructor(
    private val useCase: UseCase,  // Constructor injection ưu tiên
) : BaseViewModelWithViewEffect<...>(...)

// ── Quy tắc ─────────────────────────────
// • Constructor injection > lateinit
// • Interface cho Repository: Repository interface + RepositoryImpl
// • @Singleton cho shared, @ViewModelScoped chỉ khi cần
// • Module đặt trong feature/di/
```
