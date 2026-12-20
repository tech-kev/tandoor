<template>
    <div class="rd-root rd-imp" :class="{'rd-imp--desktop': desktop}">
        <!-- mobile: own header -->
        <header v-if="!desktop" class="rd-imp__mhead d-print-none">
            <button type="button" class="rd-imp__round rd-focus" :aria-label="$t('Back')" @click="goBack()">
                <rd-icon name="chevron-left" :size="22"></rd-icon>
            </button>
            <span class="rd-imp__mtitle">{{ $t('rd_ImportRecipe') }}</span>
            <button v-if="view != 'start' || importUrl != ''" type="button" class="rd-imp__reset rd-focus" @click="resetImporter()">
                <rd-icon name="refresh" :size="16"></rd-icon>
                {{ $t('Reset') }}
            </button>
        </header>

        <div class="rd-imp__page">
            <!-- desktop: title row -->
            <div v-if="desktop" class="rd-imp__dhead">
                <div class="rd-imp__dtitle">
                    <button v-if="view != 'start'" type="button" class="rd-imp__back rd-focus" @click="goBack()">
                        <rd-icon name="chevron-left" :size="18"></rd-icon>
                        {{ $t('Back') }}
                    </button>
                    <span v-else class="rd-imp__crumb">{{ $t('rd_NavRecipes') }} / {{ $t('Import') }}</span>
                    <h1 v-if="view != 'start'" class="rd-imp__h1d">{{ $t('rd_ImportRecipe') }}</h1>
                </div>
                <button v-if="view != 'start' || importUrl != ''" type="button" class="rd-btn rd-btn--outline rd-focus" @click="resetImporter()">
                    <rd-icon name="refresh" :size="18"></rd-icon>
                    {{ $t('Reset') }}
                </button>
            </div>

            <!-- loading skeleton while a recipe is read -->
            <div v-if="recipeLoading" class="rd-imp__col rd-imp__skeleton" aria-busy="true" :aria-label="$t('rd_LoadingRecipe')">
                <span class="rd-imp__reading">{{ sourceHost ? $t('rd_Reading', {host: sourceHost}) : $t('rd_LoadingRecipe') + ' …' }}</span>
                <div class="rd-imp__sk rd-imp__sk--img"></div>
                <div class="rd-imp__sk" style="height: 28px; width: 80%"></div>
                <div class="rd-imp__sk" style="height: 16px; width: 55%"></div>
                <div class="rd-imp__sk-grid">
                    <div class="rd-imp__sk" style="height: 64px"></div>
                    <div class="rd-imp__sk" style="height: 64px"></div>
                    <div class="rd-imp__sk" style="height: 64px"></div>
                </div>
                <div class="rd-imp__sk" style="height: 16px; width: 90%"></div>
                <div class="rd-imp__sk" style="height: 16px; width: 70%"></div>
            </div>

            <!-- ============ start: URL + other ways ============ -->
            <div v-else-if="view == 'start'" class="rd-imp__start">
                <div class="rd-imp__start-main">
                    <div class="rd-imp__intro">
                        <h1 class="rd-imp__h1">{{ $t('rd_ImportHeadline') }}</h1>
                        <p class="rd-imp__lead">{{ $t('rd_ImportLead') }}</p>
                    </div>
                    <form class="rd-imp__url-card" @submit.prevent="loadFromUrl()">
                        <label class="rd-imp__field">
                            <span class="rd-imp__label">{{ $t('rd_RecipeUrl') }}</span>
                            <span class="rd-imp__url">
                                <rd-icon name="link" :size="18"></rd-icon>
                                <input ref="urlInput" v-model="importUrl" type="url" inputmode="url" autocomplete="url" placeholder="https://…"
                                       class="rd-imp__url-input" enterkeyhint="go">
                            </span>
                        </label>
                        <div class="rd-imp__url-actions">
                            <button v-if="canReadClipboard" type="button" class="rd-btn rd-btn--outline rd-imp__btn48 rd-focus" @click="pasteFromClipboard()">
                                {{ $t('rd_FromClipboard') }}
                            </button>
                            <button type="submit" class="rd-btn rd-btn--primary rd-imp__btn48 rd-imp__grow rd-focus" :disabled="importUrl.trim() == ''">
                                {{ $t('rd_LoadRecipe') }}
                            </button>
                        </div>
                        <import-error-card v-if="importType == 'url'"></import-error-card>
                    </form>
                </div>

                <div class="rd-imp__other">
                    <h2 class="rd-imp__h2">{{ $t('rd_ImportOther') }}</h2>
                    <button v-for="w in otherWays" :key="w.key" type="button" class="rd-imp__way rd-focus" @click="openWay(w.key)">
                        <span class="rd-imp__way-icon" :class="`rd-imp__way-icon--${w.color}`"><rd-icon :name="w.icon" :size="22"></rd-icon></span>
                        <span class="rd-imp__way-text">
                            <span class="rd-imp__way-title">{{ w.title }}</span>
                            <span class="rd-imp__way-sub">{{ w.subtitle }}</span>
                        </span>
                        <rd-icon name="chevron-right" :size="18" class="rd-imp__way-chev"></rd-icon>
                    </button>
                </div>
            </div>

            <!-- ============ AI import ============ -->
            <section v-else-if="view == 'ai'" class="rd-imp__col">
                <div class="rd-imp__panel-head">
                    <span class="rd-imp__way-icon rd-imp__way-icon--purple"><rd-icon name="camera" :size="22"></rd-icon></span>
                    <h2 class="rd-imp__h2">{{ $t('rd_ImportAiTitle') }}</h2>
                </div>
                <div class="rd-card rd-imp__panel">
                    <div class="rd-imp__row">
                        <v-model-select model="AiProvider" v-model="selectedAiProvider" hide-details class="rd-imp__grow"></v-model-select>
                        <router-link :to="{name: 'ModelListPage', params: {model: 'AiProvider'}}" class="rd-icon-btn rd-imp__icon-link rd-focus"
                                     :aria-label="$t('rd_AiProviderSettings')" :title="$t('rd_AiProviderSettings')">
                            <rd-icon name="settings" :size="20"></rd-icon>
                        </router-link>
                    </div>
                    <rd-segment v-model="aiMode" :items="[{title: $t('File'), value: 'file'}, {title: $t('Text'), value: 'text'}]" :label="$t('Type')"></rd-segment>
                    <v-file-upload v-if="aiMode == 'file'" v-model="image" clearable density="compact" :title="$t('rd_AiFileHint')"></v-file-upload>
                    <v-textarea v-else v-model="sourceImportText" :label="$t('Text')" auto-grow rows="6" hide-details></v-textarea>
                    <button type="button" class="rd-btn rd-btn--primary rd-imp__btn48 rd-focus"
                            :disabled="selectedAiProvider == undefined || (aiMode == 'file' && image == null) || (aiMode == 'text' && sourceImportText == '')"
                            @click="loadRecipeFromAiImport()">{{ $t('rd_LoadRecipe') }}
                    </button>
                    <import-error-card></import-error-card>
                </div>
            </section>

            <!-- ============ JSON / HTML ============ -->
            <section v-else-if="view == 'source'" class="rd-imp__col">
                <div class="rd-imp__panel-head">
                    <span class="rd-imp__way-icon rd-imp__way-icon--green"><rd-icon name="code" :size="22"></rd-icon></span>
                    <h2 class="rd-imp__h2">{{ $t('rd_ImportSourceTitle') }}</h2>
                </div>
                <div class="rd-card rd-imp__panel">
                    <v-textarea v-model="sourceImportText" label="JSON/HTML" :hint="$t('SourceImportHelp')" persistent-hint rows="8" autofocus></v-textarea>
                    <button type="button" class="rd-btn rd-btn--primary rd-imp__btn48 rd-focus" :disabled="sourceImportText == ''"
                            @click="loadRecipeFromUrl({data: sourceImportText})">{{ $t('rd_LoadRecipe') }}
                    </button>
                    <import-error-card></import-error-card>
                </div>
            </section>

            <!-- ============ app / file import ============ -->
            <section v-else-if="view == 'app'" class="rd-imp__col rd-imp__col--wide">
                <div class="rd-imp__panel-head">
                    <span class="rd-imp__way-icon rd-imp__way-icon--blue"><rd-icon name="file-download" :size="22"></rd-icon></span>
                    <h2 class="rd-imp__h2">{{ $t('rd_ImportAppTitle') }}</h2>
                </div>
                <span class="rd-imp__label">{{ $t('rd_ChooseApp') }}</span>
                <div class="rd-imp__apps" role="radiogroup" :aria-label="$t('rd_ChooseApp')">
                    <div v-for="i in INTEGRATIONS" :key="i.id" class="rd-imp__app" :class="{'rd-imp__app--on': importApp == i.id}">
                        <button type="button" role="radio" :aria-checked="importApp == i.id" class="rd-imp__app-btn rd-focus" @click="importApp = i.id">
                            <rd-icon :name="importApp == i.id ? 'check' : 'file-text'" :size="18"></rd-icon>
                            {{ i.name }}
                        </button>
                        <a :href="i.helpUrl" target="_blank" rel="noopener" class="rd-imp__app-help rd-focus" :aria-label="`${$t('Help')}: ${i.name}`">
                            <rd-icon name="help" :size="16"></rd-icon>
                        </a>
                    </div>
                </div>
                <div class="rd-card rd-imp__panel">
                    <v-file-upload v-model="appImportFiles" multiple density="compact"></v-file-upload>
                    <v-checkbox v-model="appImportDuplicates" :label="$t('Duplicate')" :hint="$t('import_duplicates')" persistent-hint></v-checkbox>
                    <template v-if="importApp == 'MEALIE1'">
                        <v-checkbox v-model="appImportMealPlans" :label="$t('ImportMealPlans')" hide-details></v-checkbox>
                        <v-checkbox v-model="appImportShoppingLists" :label="$t('ImportShoppingList')" hide-details></v-checkbox>
                        <v-checkbox v-model="appImportNutritionsPerServing" :label="$t('NutritionsPerServing')" :hint="$t('NutritionsPerServingHelp')"
                                    persistent-hint></v-checkbox>
                    </template>
                    <button type="button" class="rd-btn rd-btn--primary rd-imp__btn48 rd-focus" :disabled="appImportFiles.length == 0 || fileApiLoading"
                            @click="appImport()">
                        <v-progress-circular v-if="fileApiLoading" indeterminate size="16" width="2"></v-progress-circular>
                        {{ $t('Import') }}
                    </button>
                </div>
            </section>

            <section v-else-if="view == 'app_log'" class="rd-imp__col rd-imp__col--wide">
                <h2 class="rd-imp__h2">{{ $t('Import') }}</h2>
                <div class="rd-card rd-imp__panel">
                    <import-log-viewer :import-log="appImportLog" v-if="appImportLog"></import-log-viewer>
                    <v-progress-linear v-else indeterminate color="primary"></v-progress-linear>
                </div>
                <router-link v-if="appImportLog && !appImportLog.running && appImportLog.keyword" :to="{name: 'SearchPage', query: {keywords: appImportLog.keyword.id}}"
                             class="rd-btn rd-btn--primary rd-imp__btn48">{{ $t('View_Recipes') }}
                </router-link>
            </section>

            <!-- ============ bookmarklet ============ -->
            <section v-else-if="view == 'bookmarklet'" class="rd-imp__col">
                <div class="rd-imp__panel-head">
                    <span class="rd-imp__way-icon rd-imp__way-icon--yellow"><rd-icon name="bookmark" :size="22"></rd-icon></span>
                    <h2 class="rd-imp__h2">{{ $t('rd_ImportBookmarkletTitle') }}</h2>
                </div>
                <div class="rd-card rd-imp__panel">
                    <p class="rd-imp__text">{{ $t('BookmarkletImportSubtitle') }}</p>
                    <ol class="rd-imp__steps-list">
                        <li>
                            <span>{{ $t('BookmarkletHelp1') }}</span>
                            <a :href="bookmarkletContent" class="rd-btn rd-btn--primary rd-imp__bookmarklet" @click.prevent>
                                <rd-icon name="bookmark" :size="18"></rd-icon>
                                {{ $t('ImportIntoTandoor') }}
                            </a>
                        </li>
                        <li>{{ $t('BookmarkletHelp2') }}</li>
                        <li>{{ $t('BookmarkletHelp3') }}</li>
                    </ol>
                </div>
            </section>

            <!-- ============ URL list ============ -->
            <section v-else-if="view == 'url_list'" class="rd-imp__col">
                <div class="rd-imp__panel-head">
                    <span class="rd-imp__way-icon rd-imp__way-icon--accent"><rd-icon name="list" :size="22"></rd-icon></span>
                    <h2 class="rd-imp__h2">{{ $t('rd_ImportListTitle') }}</h2>
                </div>
                <div class="rd-card rd-imp__panel">
                    <v-textarea v-model="urlListImportInput" :hint="$t('one_url_per_line')" persistent-hint auto-grow rows="6" max-rows="20"
                                placeholder="https://…"></v-textarea>
                    <button type="button" class="rd-btn rd-btn--primary rd-imp__btn48 rd-focus" :disabled="urlListImportInput.trim().length == 0"
                            @click="view = 'url_list_import'; doListImport()">{{ $t('Import') }}
                    </button>
                </div>
            </section>

            <section v-else-if="view == 'url_list_import'" class="rd-imp__col">
                <h2 class="rd-imp__h2">{{ $t('rd_ImportListTitle') }}</h2>
                <div class="rd-card rd-imp__panel">
                    <v-progress-linear color="primary" :height="24" rounded :model-value="urlListImportedRecipes.length / urlListTotal * 100">
                        <span class="rd-num">{{ $t('rd_ImportProgress', {done: urlListImportedRecipes.length, total: urlListTotal}) }}</span>
                    </v-progress-linear>
                    <div class="rd-imp__list">
                        <router-link v-for="r in urlListImportedRecipes" :key="r.id" :to="{name: 'RecipeViewPage', params: {id: r.id}}" target="_blank"
                                     class="rd-imp__list-item rd-focus">
                            <span class="rd-imp__way-title">{{ r.name }}</span>
                            <span class="rd-imp__way-sub">{{ r.sourceUrl }}</span>
                        </router-link>
                    </div>
                    <button type="button" class="rd-btn rd-btn--outline rd-imp__btn48 rd-focus" :disabled="loading" @click="resetImporter()">{{ $t('Reset') }}</button>
                </div>
            </section>

            <!-- ============ preview of the found recipe ============ -->
            <section v-else-if="view == 'preview' && importResponse.recipe" class="rd-imp__col rd-imp__preview">
                <div class="rd-imp__preview-media">
                <span class="rd-imp__found">✓ {{ $t('rd_RecipeDetected') }}<template v-if="sourceHost"> · {{ sourceHost }}</template></span>
                <div class="rd-imp__photo rd-photo">
                    <img v-if="importResponse.recipe.imageUrl" :src="importResponse.recipe.imageUrl" alt="">
                    <span v-else>{{ $t('rd_NoPhoto') }}</span>
                </div>
                <import-image-chooser v-if="(importResponse.images?.length ?? 0) > 1"></import-image-chooser>
                </div>
                <div class="rd-imp__preview-info">
                <div class="rd-imp__title-block">
                    <h2 class="rd-imp__title">{{ importResponse.recipe.name }}</h2>
                    <span v-if="previewMeta" class="rd-imp__meta">{{ previewMeta }}</span>
                </div>
                <div class="rd-imp__stats">
                    <div class="rd-imp__stat">
                        <span class="rd-imp__stat-num rd-num">{{ ingredientCount }}</span>
                        <span class="rd-imp__stat-label">{{ $t('Ingredients') }}</span>
                    </div>
                    <div class="rd-imp__stat">
                        <span class="rd-imp__stat-num rd-num">{{ importResponse.recipe.steps.length }}</span>
                        <span class="rd-imp__stat-label">{{ $t('Steps') }}</span>
                    </div>
                </div>
                <import-duplicates-card></import-duplicates-card>
                <import-keyword-chooser></import-keyword-chooser>
                <div class="rd-imp__actions">
                    <button type="button" class="rd-btn rd-btn--primary rd-imp__btn56 rd-focus" :disabled="loading || fileApiLoading" @click="createRecipeFromImport(false)">
                        <v-progress-circular v-if="loading || fileApiLoading" indeterminate size="18" width="2"></v-progress-circular>
                        {{ $t('Import') }}
                    </button>
                    <button type="button" class="rd-btn rd-btn--outline rd-imp__btn52 rd-focus" @click="view = 'edit'">{{ $t('rd_EditFirst') }}</button>
                    <button type="button" class="rd-btn rd-btn--ghost rd-focus" @click="resetImporter()">{{ $t('rd_OtherLink') }}</button>
                </div>
                </div>
            </section>

            <!-- ============ detailed editing before import ============ -->
            <section v-else-if="view == 'edit' && importResponse.recipe" class="rd-imp__col rd-imp__col--wide">
                <import-duplicates-card></import-duplicates-card>

                <v-defaults-provider :defaults="{VTextarea: {variant: 'solo-filled', flat: true, rounded: 'lg'}, VNumberInput: {variant: 'solo-filled', flat: true, rounded: 'lg', controlVariant: 'split'}}">
                <div class="rd-card rd-imp__panel">
                    <h3 class="rd-imp__h3">{{ $t('Recipe') }}</h3>
                    <v-text-field :label="$t('Name')" v-model="importResponse.recipe.name" :rules="[['maxLength', 128]]"></v-text-field>
                    <div class="rd-imp__grid2">
                        <v-number-input :label="$t('Servings')" v-model="importResponse.recipe.servings" :precision="2" :min="0"></v-number-input>
                        <v-text-field :label="$t('ServingsText')" v-model="importResponse.recipe.servingsText"></v-text-field>
                    </div>
                    <v-textarea :label="$t('Description')" v-model="importResponse.recipe.description" :rules="[['maxLength', 512]]" counter clearable rows="2"
                                auto-grow></v-textarea>
                </div>
                </v-defaults-provider>

                <div class="rd-card rd-imp__panel">
                    <h3 class="rd-imp__h3">{{ $t('Image') }}</h3>
                    <div class="rd-imp__photo rd-imp__photo--sm rd-photo">
                        <img v-if="importResponse.recipe.imageUrl" :src="importResponse.recipe.imageUrl" alt="">
                        <span v-else>{{ $t('rd_NoPhoto') }}</span>
                    </div>
                    <import-image-chooser v-if="(importResponse.images?.length ?? 0) > 0"></import-image-chooser>
                </div>

                <div class="rd-card rd-imp__panel">
                    <import-keyword-chooser></import-keyword-chooser>
                </div>

                <div class="rd-imp__steps-head">
                    <h3 class="rd-imp__h2">{{ $t('Steps') }}</h3>
                    <div class="rd-imp__tools">
                        <button type="button" class="rd-imp__tool rd-focus" @click="autoSortIngredients()">
                            <rd-icon name="sparkles" :size="16"></rd-icon>
                            {{ $t('rd_AssignIngredients') }}
                        </button>
                        <button type="button" class="rd-imp__tool rd-focus" @click="handleSplitAllSteps()">
                            <rd-icon name="scissors" :size="16"></rd-icon>
                            {{ $t('rd_SplitAll') }}
                        </button>
                        <button type="button" class="rd-imp__tool rd-focus" @click="handleMergeAllSteps()">
                            <rd-icon name="merge" :size="16"></rd-icon>
                            {{ $t('rd_MergeAll') }}
                        </button>
                        <ai-action-button :text="$t('Auto_Sort')" prepend-icon="$ai" :loading="aiStepSortLoading" @selected="aiStepSort"
                                          class="rd-imp__ai"></ai-action-button>
                    </div>
                </div>

                <article v-for="(s, stepIndex) in importResponse.recipe.steps" :key="objectKey(s)" class="rd-card rd-imp__step">
                    <div class="rd-imp__step-head">
                        <span class="rd-imp__step-num rd-num">{{ stepIndex + 1 }}</span>
                        <span class="rd-imp__step-title">{{ $t('rd_StepFallback', {n: stepIndex + 1}) }}</span>
                        <button type="button" class="rd-imp__icon-btn rd-focus" :aria-label="$t('rd_StepMenu')">
                            <rd-icon name="more-vertical" :size="20"></rd-icon>
                            <v-menu activator="parent">
                                <v-list>
                                    <v-list-item @click="splitStep(importResponse.recipe!.steps, s, '\n')">
                                        <template #prepend><rd-icon name="scissors" :size="18" class="me-4"></rd-icon></template>
                                        {{ $t('rd_SplitStep') }}
                                    </v-list-item>
                                    <v-list-item v-if="stepIndex < importResponse.recipe.steps.length - 1" @click="mergeStep(s)">
                                        <template #prepend><rd-icon name="merge" :size="18" class="me-4"></rd-icon></template>
                                        {{ $t('rd_MergeWithNext') }}
                                    </v-list-item>
                                    <v-list-item class="rd-imp__danger" @click="deleteStep(s)">
                                        <template #prepend><rd-icon name="trash" :size="18" class="me-4"></rd-icon></template>
                                        {{ $t('Delete') }}
                                    </v-list-item>
                                </v-list>
                            </v-menu>
                        </button>
                    </div>
                    <div class="rd-imp__step-body">
                        <vue-draggable v-model="s.ingredients" group="ingredients" handle=".rd-imp-grip" :empty-insert-threshold="25" class="rd-imp__ings">
                            <div v-for="(i, ingredientIndex) in s.ingredients" :key="objectKey(i)" class="rd-imp__ing">
                                <span class="rd-imp-grip" aria-hidden="true"><rd-icon name="grip" :size="16"></rd-icon></span>
                                <button type="button" class="rd-imp__ing-text rd-focus" @click="editingIngredient = i; dialog = true">
                                    <span class="rd-imp__ing-amount rd-num">{{ i.amount ? $n(i.amount) : '' }} {{ i.unit?.name ?? '' }}</span>
                                    <span class="rd-imp__ing-food">{{ i.food?.name ?? '' }}<span v-if="i.note" class="rd-imp__ing-note">, {{ i.note }}</span></span>
                                </button>
                                <button type="button" class="rd-imp__icon-btn rd-imp__icon-btn--sm rd-focus" :aria-label="$t('Options')">
                                    <rd-icon name="more-vertical" :size="18"></rd-icon>
                                    <v-menu activator="parent">
                                        <v-list>
                                            <v-list-item @click="editingIngredient = i; dialog = true">
                                                <template #prepend><rd-icon name="pencil" :size="18" class="me-4"></rd-icon></template>
                                                {{ $t('Edit') }}
                                            </v-list-item>
                                            <v-list-item @click="editingIngredientIndex = ingredientIndex; editingStepIndex = stepIndex; editingStep = s; dialogIngredientSorter = true">
                                                <template #prepend><rd-icon name="arrow-up-down" :size="18" class="me-4"></rd-icon></template>
                                                {{ $t('Move') }}
                                            </v-list-item>
                                            <v-list-item class="rd-imp__danger" @click="deleteIngredient(s, i)">
                                                <template #prepend><rd-icon name="trash" :size="18" class="me-4"></rd-icon></template>
                                                {{ $t('Delete') }}
                                            </v-list-item>
                                        </v-list>
                                    </v-menu>
                                </button>
                            </div>
                        </vue-draggable>
                        <textarea v-model="s.instruction" class="rd-imp__instr" :rows="Math.min(14, Math.max(3, (s.instruction ?? '').split('\n').length + 1))"
                                  :aria-label="$t('Instructions')"></textarea>
                    </div>
                </article>
                <button type="button" class="rd-imp__add-step rd-focus" @click="addStep()">+ {{ $t('rd_AddStep') }}</button>

                <div class="rd-imp__bar">
                    <button type="button" class="rd-btn rd-btn--outline rd-imp__btn48 rd-focus" :disabled="loading || fileApiLoading" @click="createRecipeFromImport(true)">
                        {{ $t('rd_ImportAndEdit') }}
                    </button>
                    <button type="button" class="rd-btn rd-btn--primary rd-imp__btn48 rd-imp__grow rd-focus" :disabled="loading || fileApiLoading"
                            @click="createRecipeFromImport(false)">
                        <v-progress-circular v-if="loading || fileApiLoading" indeterminate size="18" width="2"></v-progress-circular>
                        {{ $t('Import') }}
                    </button>
                </div>
            </section>
        </div>
    </div>

    <v-dialog max-width="450px" v-model="dialog">
        <v-card class="rd-root">
            <v-closable-card-title v-model="dialog" :title="$t('Ingredient Editor')"></v-closable-card-title>
            <v-card-text>
                <v-text-field :label="$t('Original_Text')" v-model="editingIngredient.originalText" readonly></v-text-field>
                <v-text-field :label="$t('Amount')" v-model="editingIngredient.amount"></v-text-field>
                <v-text-field :label="$t('Unit')" v-model="editingIngredient.unit.name" v-if="editingIngredient.unit">
                    <template #append-inner>
                        <v-btn icon="$delete" variant="plain" color="delete" :aria-label="$t('Delete')" @click="(editingIngredient as any).unit = null"></v-btn>
                    </template>
                </v-text-field>
                <v-btn prepend-icon="$create" variant="tonal" class="mb-4" @click="editingIngredient.unit = {name: ''}" v-else>{{ $t('Unit') }}</v-btn>
                <v-text-field :label="$t('Food')" v-model="editingIngredient.food.name" v-if="editingIngredient.food"></v-text-field>
                <v-text-field :label="$t('Note')" v-model="editingIngredient.note"></v-text-field>
            </v-card-text>
            <v-card-actions>
                <v-btn color="primary" variant="flat" @click="dialog = false">{{ $t('Done') }}</v-btn>
            </v-card-actions>
        </v-card>
    </v-dialog>

    <step-ingredient-sorter-dialog v-if="importResponse.recipe" :step-index="editingStepIndex" :step="editingStep as any" :recipe="importResponse.recipe as any"
                                   v-model="dialogIngredientSorter" :ingredient-index="editingIngredientIndex"></step-ingredient-sorter-dialog>
</template>

<script lang="ts" setup>

import {useI18n} from "vue-i18n";
import {computed, defineComponent, h, nextTick, onMounted, ref, useTemplateRef} from "vue";
import {
    AccessToken,
    AiProvider,
    ApiApi,
    ImportLog,
    Keyword,
    Recipe,
    type RecipeFromSource,
    RecipeFromSourceResponse,
    type SourceImportIngredient,
    SourceImportKeyword,
    SourceImportStep,
    Step
} from "@/openapi";
import {ErrorMessageType, MessageType, PreparedMessage, useMessageStore} from "@/stores/MessageStore";
import {RouterLink, useRouter} from "vue-router";
import {useUserPreferenceStore} from "@/stores/UserPreferenceStore";
import {VueDraggable} from "vue-draggable-plus";
import VClosableCardTitle from "@/components/dialogs/VClosableCardTitle.vue";
import {useFileApi} from "@/composables/useFileApi";
import {useDisplay} from "vuetify";
import {useUrlSearchParams} from "@vueuse/core";
import {INTEGRATIONS} from "@/utils/integration_utils";
import {VFileUpload} from 'vuetify/labs/VFileUpload'
import ImportLogViewer from "@/components/display/ImportLogViewer.vue";
import {DateTime} from "luxon";
import {useDjangoUrls} from "@/composables/useDjangoUrls";
import bookmarkletJs from '@/assets/bookmarklet_v3?url'
import StepIngredientSorterDialog from "@/components/dialogs/StepIngredientSorterDialog.vue";
import {mergeAllSteps, splitAllSteps, splitStep} from "@/utils/step_utils.ts";
import VModelSelect from "@/components/inputs/VModelSelect.vue";
import AiActionButton from "@/components/buttons/AiActionButton.vue";
import RdIcon from "@/components/redesign/RdIcon.vue";
import RdSegment from "@/components/redesign/RdSegment.vue";
import {objectKey} from "@/components/redesign/editor/editor_utils";

/**
 * Redesign der Importseite (Kopie von pages/RecipeImportPage.vue, Logik unverändert übernommen):
 * großes URL-Feld, Lade-Skeleton, Vorschau mit Stichwortauswahl, „Importieren“ / „Erst bearbeiten“ (Bild, Stichwörter,
 * Schritte, Zutaten), alle weiteren Importwege (KI, App/Datei, Lesezeichen, JSON/HTML, URL-Liste) als Karten.
 */

type ImportView = 'start' | 'ai' | 'source' | 'app' | 'app_log' | 'bookmarklet' | 'url_list' | 'url_list_import' | 'preview' | 'edit'

function doListImport() {
    urlList.value = urlListImportInput.value.split('\n').filter(u => u.trim() != '')
    urlListTotal.value = urlList.value.length
    loading.value = true
    importFromUrlList()
}

function importFromUrlList() {
    let api = new ApiApi()
    let url = urlList.value.pop()

    if (url != undefined && url.trim() != '') {

        api.apiRecipeFromSourceCreate({recipeFromSource: {url: url}}).then(sourceResponse => {
            if (sourceResponse.recipe) {
                api.apiRecipeCreate({recipe: sourceResponse.recipe as unknown as Recipe}).then(recipe => {
                    urlListImportedRecipes.value.push(recipe)
                    updateRecipeImage(recipe.id!, null, sourceResponse.recipe?.imageUrl).then(imageResponse => {
                        setTimeout(importFromUrlList, 500)
                    })
                }).catch(err => {
                    setTimeout(importFromUrlList, 500)
                }).finally(() => {
                    loading.value = false
                })
            }
        }).catch(err => {
            if (err.response.status == 429) {
                useMessageStore().addPreparedMessage(PreparedMessage.RATE_LIMIT, err)
            } else {
                useMessageStore().addMessage(MessageType.WARNING, t('ErrorUrlListImport'), 8000, url)
            }
            urlListImportInput.value = url + '\n' + urlList.value.join('\n')
            view.value = 'url_list'
        })
    } else {
        useMessageStore().addPreparedMessage(PreparedMessage.CREATE_SUCCESS)
        loading.value = false
    }
}

const aiStepSortLoading = ref(false)
const params = useUrlSearchParams('history', {})
const {lgAndUp} = useDisplay()
const desktop = computed(() => lgAndUp.value)
const router = useRouter()
const {t} = useI18n()
const {updateRecipeImage, doAiImport, doAppImport, fileApiLoading} = useFileApi()
const {getFullUrl} = useDjangoUrls()

const bookmarkletContent = computed(() => {
    return 'javascript:(function(){' +
        'if(window.bookmarkletTandoor!==undefined){' +
        'bookmarkletTandoor();' +
        '} else {' +
        `localStorage.setItem("importURL", "${getFullUrl('/api/bookmarklet-import/')}");` +
        `localStorage.setItem("redirectURL", "${getFullUrl('/recipe/import/')}");` +
        `localStorage.setItem("token", "${bookmarkletToken.value}");` +
        `document.body.appendChild(document.createElement("script")).src="${bookmarkletJs}"}` +
        `})()`
})

const view = ref<ImportView>('start')
const importType = ref<'url' | 'ai' | 'app' | 'bookmarklet' | 'source' | 'url-list'>("url")
const importApp = ref('DEFAULT')
const dialog = ref(false)

const loading = ref(false)
const recipeLoading = ref(false)

const importUrl = ref("")
const urlInput = useTemplateRef<HTMLInputElement>('urlInput')

const urlListImportInput = ref("")
const urlList = ref([] as string[])
const urlListTotal = ref(0)
const urlListImportedRecipes = ref([] as Recipe[])

const sourceImportText = ref("")
const appImportFiles = ref<File[]>([])
const appImportDuplicates = ref(false)
const appImportMealPlans = ref(true)
const appImportShoppingLists = ref(true)
const appImportNutritionsPerServing = ref(false)
const appImportLog = ref<null | ImportLog>(null)
const image = ref<any>(null)
const aiMode = ref<'file' | 'text'>('file')
const selectedAiProvider = ref<undefined | AiProvider>(useUserPreferenceStore().activeSpace.aiDefaultProvider)

const bookmarkletToken = ref("")

const importResponse = ref({} as RecipeFromSourceResponse)
const editingIngredient = ref({} as SourceImportIngredient)

// stuff for ingredient mover
const editingIngredientIndex = ref(0)
const dialogIngredientSorter = ref(false)
const editingStep = ref<Step | SourceImportStep>({} as Step)
const editingStepIndex = ref(0)

const canReadClipboard = typeof navigator !== 'undefined' && !!navigator.clipboard?.readText

/** the other import ways as cards below the URL field */
const otherWays = computed(() => {
    const ways: { key: ImportView, title: string, subtitle: string, icon: string, color: string }[] = []
    if (useUserPreferenceStore().activeSpace.aiEnabled) {
        ways.push({key: 'ai', title: t('rd_ImportAiTitle'), subtitle: t('rd_ImportAiText'), icon: 'camera', color: 'purple'})
    }
    ways.push({key: 'app', title: t('rd_ImportAppTitle'), subtitle: t('rd_ImportAppText'), icon: 'file-download', color: 'blue'})
    ways.push({key: 'bookmarklet', title: t('rd_ImportBookmarkletTitle'), subtitle: t('rd_ImportBookmarkletText'), icon: 'bookmark', color: 'yellow'})
    ways.push({key: 'source', title: t('rd_ImportSourceTitle'), subtitle: t('SourceImportSubtitle'), icon: 'code', color: 'green'})
    ways.push({key: 'url_list', title: t('rd_ImportListTitle'), subtitle: t('UrlListSubtitle'), icon: 'list', color: 'accent'})
    return ways
})

/** host name of the imported page, shown in the loading and preview state */
const sourceHost = computed(() => {
    const url = importResponse.value.recipe?.sourceUrl || (importType.value == 'url' ? importUrl.value : '')
    try {
        return url ? new URL(url).hostname.replace(/^www\./, '') : ''
    } catch {
        return ''
    }
})

const ingredientCount = computed(() => importResponse.value.recipe?.steps.reduce((sum, s) => sum + s.ingredients.length, 0) ?? 0)

const previewMeta = computed(() => {
    const r = importResponse.value.recipe
    if (!r) return ''
    const parts: string[] = []
    if (r.servings) parts.push(t('rd_ServingsCount', r.servings))
    if (r.workingTime) parts.push(t('rd_MinutesWorking', {n: r.workingTime}))
    if (r.waitingTime) parts.push(t('rd_MinutesWaiting', {n: r.waitingTime}))
    return parts.join(' · ')
})

onMounted(() => {
    loadOrCreateBookmarkletToken()

    // handle manifest share intend passing url to import page
    if (params.url && typeof params.url === "string") {
        importUrl.value = params.url
        loadRecipeFromUrl({url: importUrl.value})
    }
    if (params.text && typeof params.text === "string") {
        importUrl.value = params.text
        loadRecipeFromUrl({url: importUrl.value})
    }

    if (params.bookmarklet_import && typeof params.bookmarklet_import === "string" && !isNaN(parseInt(params.bookmarklet_import))) {
        importType.value = 'url'
        loadRecipeFromUrl({bookmarklet: parseInt(params.bookmarklet_import)})
    }
})

function openWay(way: ImportView) {
    importResponse.value = {}
    importType.value = way == 'url_list' ? 'url-list' : way as any
    view.value = way
}

function loadFromUrl() {
    if (importUrl.value.trim() != '') {
        importType.value = 'url'
        loadRecipeFromUrl({url: importUrl.value.trim()})
    }
}

function pasteFromClipboard() {
    navigator.clipboard.readText().then(text => {
        importUrl.value = text.trim()
    }).catch(() => {
        useMessageStore().addMessage(MessageType.INFO, t('rd_ClipboardUnavailable'), 5000)
    }).finally(() => {
        urlInput.value?.focus()
    })
}

/**
 * back: from editing to the preview, from everything else to the start, from the start out of the page
 */
function goBack() {
    if (view.value == 'edit') {
        view.value = 'preview'
    } else if (view.value == 'app_log') {
        view.value = 'app'
    } else if (view.value == 'url_list_import') {
        view.value = 'url_list'
    } else if (view.value != 'start') {
        importResponse.value = {}
        view.value = 'start'
    } else if (window.history.state?.back) {
        router.back()
    } else {
        router.push({name: 'StartPage'})
    }
}

/**
 * call server to load recipe from a given URl
 */
function loadRecipeFromUrl(recipeFromSourceRequest: RecipeFromSource) {
    let api = new ApiApi()
    loading.value = true
    recipeLoading.value = true
    importResponse.value = {} as RecipeFromSourceResponse

    api.apiRecipeFromSourceCreate({recipeFromSource: recipeFromSourceRequest}).then(r => {
        if (r.recipeId != null) {
            router.push({name: 'RecipeViewPage', params: {id: r.recipeId}})
            return
        }

        importResponse.value = r
        if (r.recipe && !r.error) {
            view.value = 'preview'
        }
    }).catch(err => {
        err.response.json().then((r: any) => {
            if (r.error) {
                importResponse.value = r
            } else {
                useMessageStore().addError(ErrorMessageType.FETCH_ERROR, r)
            }
        })
    }).finally(() => {
        loading.value = false
        recipeLoading.value = false
    })
}

/**
 * upload file to conversion endpoint
 */
function loadRecipeFromAiImport() {
    let request = null

    if (selectedAiProvider.value == undefined) {
        useMessageStore().addError(ErrorMessageType.CREATE_ERROR, "No AI Provider selected")
        return
    }

    if (image.value != null && aiMode.value == 'file') {
        request = doAiImport(selectedAiProvider.value.id!, image.value)
    } else if (sourceImportText.value != '' && aiMode.value == 'text') {
        request = doAiImport(selectedAiProvider.value.id!, null, sourceImportText.value)
    }

    if (request != null) {
        loading.value = true
        recipeLoading.value = true
        request.then((r: RecipeFromSourceResponse) => {
            importResponse.value = r

            if (!importResponse.value.error) {
                view.value = 'preview'
            }
        }).catch((err: any) => {
            useMessageStore().addError(ErrorMessageType.FETCH_ERROR, err)
        }).finally(() => {
            loading.value = false
            recipeLoading.value = false
        })
    }
}

function appImport() {
    doAppImport(appImportFiles.value, importApp.value, appImportDuplicates.value, appImportMealPlans.value, appImportShoppingLists.value, appImportNutritionsPerServing.value).then(r => {
        view.value = 'app_log'
        recLoadImportLog(r)
    })
}

function recLoadImportLog(importLogId: number) {
    let api = new ApiApi()

    api.apiImportLogRetrieve({id: importLogId}).then(r => {
        appImportLog.value = r
        if (r.running) {
            setTimeout(() => {
                recLoadImportLog(importLogId)
            }, 1000)
        }
    }).catch(err => {
        useMessageStore().addError(ErrorMessageType.FETCH_ERROR, err)
    })
}

/**
 * create recipe in database
 * @param editAfterImport open the recipe editor afterwards instead of the recipe view
 */
function createRecipeFromImport(editAfterImport: boolean) {
    let api = new ApiApi()

    if (importResponse.value.recipe) {
        loading.value = true
        importResponse.value.recipe.keywords = (importResponse.value.recipe.keywords ?? []).filter(k => k.importKeyword)

        api.apiRecipeCreate({recipe: importResponse.value.recipe as unknown as Recipe}).then(recipe => {
            updateRecipeImage(recipe.id!, null, importResponse.value.recipe?.imageUrl).then(r => {
                if (editAfterImport) {
                    router.push({name: 'RecipeEditPage', params: {id: recipe.id}})
                } else {
                    router.push({name: 'RecipeViewPage', params: {id: recipe.id}})
                }
            })
        }).catch(err => {
            useMessageStore().addError(ErrorMessageType.CREATE_ERROR, err)
        }).finally(() => {
            loading.value = false
        })
    }
}

/**
 * deletes the given step from the local recipe
 * @param step step to delete
 */
function deleteStep(step: SourceImportStep) {
    if (importResponse.value.recipe) {
        importResponse.value.recipe.steps.splice(importResponse.value.recipe.steps.findIndex(x => x === step), 1)
    }
}

function handleMergeAllSteps(): void {
    if (importResponse.value.recipe && importResponse.value.recipe.steps) {
        importResponse.value.recipe.steps = mergeAllSteps(importResponse.value.recipe.steps) as SourceImportStep[]
    }
}

function handleSplitAllSteps(): void {
    if (importResponse.value.recipe && importResponse.value.recipe.steps) {
        splitAllSteps(importResponse.value.recipe.steps, '\n')
    }
}

/**
 * Merge two steps (the given and next one)
 */
function mergeStep(step: SourceImportStep) {
    if (importResponse.value.recipe) {
        let step_index = importResponse.value.recipe.steps.findIndex(x => x === step)
        let removed_steps = importResponse.value.recipe.steps.splice(step_index, 2)

        importResponse.value.recipe.steps.splice(step_index, 0, {
            instruction: removed_steps.flatMap(x => x.instruction).join('\n'),
            ingredients: removed_steps.flatMap(x => x.ingredients),
            showIngredientsTable: useUserPreferenceStore().userSettings.showStepIngredients!
        })
    } else {
        useMessageStore().addMessage(MessageType.ERROR, "no steps found to split")
    }
}

/**
 * deletes the given ingredient from the given step
 */
function deleteIngredient(step: SourceImportStep, ingredient: SourceImportIngredient) {
    step.ingredients = step.ingredients.filter(i => i != ingredient)
}

/**
 * sort steps and ingredients using AI and update recipe with result
 * @param providerId provider to use for request
 */
function aiStepSort(providerId: number) {
    if (!importResponse.value.recipe) return;

    let api = new ApiApi()
    aiStepSortLoading.value = true

    api.apiAiStepSortCreate({recipe: importResponse.value.recipe as unknown as Recipe, provider: providerId}).then(r => {
        importResponse.value.recipe = r as any
    }).catch(err => {
        useMessageStore().addError(ErrorMessageType.FETCH_ERROR, err)
    }).finally(() => {
        aiStepSortLoading.value = false
    })
}

/**
 * automatically assign ingredients to steps based on text matching
 */
function autoSortIngredients() {
    if (importResponse.value.recipe) {
        let ingredients = importResponse.value.recipe.steps.flatMap(s => s.ingredients)
        importResponse.value.recipe.steps.forEach(s => s.ingredients = [])

        ingredients.forEach(i => {
            let found = false
            importResponse.value.recipe!.steps.forEach(s => {
                if (i.food && s.instruction.toLowerCase().includes(i.food.name.trim().toLowerCase()) && !found) {
                    found = true
                    s.ingredients.push(i)
                }
            })
            if (!found) {
                importResponse.value.recipe!.steps[0].ingredients.push(i)
            }
        })
    } else {
        useMessageStore().addMessage(MessageType.ERROR, "no steps found to split")
    }
}

/**
 * add a new (empty) step at the end of the step list
 */
function addStep() {
    importResponse.value.recipe?.steps.push({
        ingredients: [],
        instruction: ''
    } as SourceImportStep)
}

/**
 * load or create an AccessToken with the bookmarklet scope for use in the bookmarklet code
 */
function loadOrCreateBookmarkletToken() {
    let api = new ApiApi()
    api.apiAccessTokenList().then(r => {
        r.forEach(token => {
            if (token.scope == 'bookmarklet') {
                bookmarkletToken.value = token.token
            }
        })

        if (bookmarkletToken.value == '') {
            api.apiAccessTokenCreate({accessToken: {scope: 'bookmarklet', expires: DateTime.now().plus({year: 100}).toJSDate()} as AccessToken}).then(r => {
                bookmarkletToken.value = r.token
            })
        }
    })
}

/**
 * reset the importer at any point (state reset instead of a page reload, the entry parameters are removed from the URL)
 */
function resetImporter() {
    view.value = 'start'
    importType.value = 'url'
    importUrl.value = ''
    importResponse.value = {}
    sourceImportText.value = ''
    urlListImportInput.value = ''
    urlList.value = []
    urlListTotal.value = 0
    urlListImportedRecipes.value = []
    appImportFiles.value = []
    appImportLog.value = null
    image.value = null
    loading.value = false
    recipeLoading.value = false
    if (Object.keys(router.currentRoute.value.query).length > 0) {
        router.replace({query: {}})
    }
    nextTick(() => urlInput.value?.focus())
}

/* ---------- small template parts used in several views ---------- */

/** error from the last load attempt (403 → hint to the bookmarklet) */
const ImportErrorCard = defineComponent({
    setup() {
        return () => {
            if (!importResponse.value.error) return null
            const notAllowed = (importResponse.value.msg ?? '').includes('403')
            return h('div', {class: 'rd-imp-error', role: 'alert'}, [
                h('strong', t('Error')),
                h('p', notAllowed ? t('ImportNotAllowed') : importResponse.value.msg),
                notAllowed ? h('button', {
                    type: 'button', class: 'rd-btn rd-btn--outline rd-focus',
                    onClick: () => openWay('bookmarklet')
                }, t('Bookmarklet')) : null,
            ])
        }
    }
})

/** list of recipes with the same source URL */
const ImportDuplicatesCard = defineComponent({
    setup() {
        return () => {
            const duplicates = importResponse.value.duplicates ?? []
            if (duplicates.length == 0) return null
            return h('div', {class: 'rd-imp-dup', role: 'note'}, [
                h('strong', t('Duplicate')),
                h('p', t('DuplicateFoundInfo')),
                h('div', {class: 'rd-imp-dup__list'}, duplicates.map(r => h(RouterLink, {
                    to: {name: 'RecipeViewPage', params: {id: r.id}},
                    class: 'rd-imp-dup__link rd-focus'
                }, () => `${r.name} (#${r.id})`)))
            ])
        }
    }
})

/** available images, click selects */
const ImportImageChooser = defineComponent({
    setup() {
        return () => h('div', {class: 'rd-imp-images', role: 'radiogroup', 'aria-label': t('rd_ChoosePhoto')},
            (importResponse.value.images ?? []).map((src, i) => {
                const selected = importResponse.value.recipe?.imageUrl == src
                return h('button', {
                    type: 'button', role: 'radio', 'aria-checked': selected, 'aria-label': `${t('Image')} ${i + 1}`,
                    class: ['rd-imp-images__item', 'rd-focus', {'rd-imp-images__item--on': selected}],
                    onClick: () => {
                        if (importResponse.value.recipe) importResponse.value.recipe.imageUrl = src
                    }
                }, [h('img', {src: src, alt: '', loading: 'lazy'})])
            }))
    }
})

/** keywords to take over (toggle) plus adding further keywords */
const ImportKeywordChooser = defineComponent({
    setup() {
        const adding = ref(false)
        return () => {
            const keywords = importResponse.value.recipe?.keywords ?? []
            return h('div', {class: 'rd-imp-kw'}, [
                h('span', {class: 'rd-imp-kw__label'}, t('rd_TakeKeywords')),
                h('div', {class: 'rd-imp-kw__list'}, [
                    ...keywords.map((k: SourceImportKeyword) => h('button', {
                        type: 'button', 'aria-pressed': !!k.importKeyword,
                        class: ['rd-imp-kw__chip', 'rd-focus', {'rd-imp-kw__chip--on': k.importKeyword}],
                        onClick: () => k.importKeyword = !k.importKeyword
                    }, (k.importKeyword ? '✓ ' : '+ ') + (k.label || k.name))),
                    adding.value ? null : h('button', {
                        type: 'button', class: 'rd-imp-kw__add rd-focus', onClick: () => adding.value = true
                    }, '+ ' + t('rd_Keyword')),
                ]),
                adding.value ? h(VModelSelect, {
                    model: 'Keyword', create: true, searchOnLoad: true, modelValue: null, density: 'compact', hideDetails: true, label: t('rd_Keyword'),
                    'onUpdate:modelValue': (kw: Keyword | null) => {
                        if (kw && importResponse.value.recipe) {
                            if (!importResponse.value.recipe.keywords) importResponse.value.recipe.keywords = []
                            importResponse.value.recipe.keywords.push({id: kw.id, name: kw.name, label: kw.label ?? kw.name, importKeyword: true})
                        }
                        adding.value = false
                    }
                }) : null,
            ])
        }
    }
})
</script>

<style scoped>
.rd-imp {
    min-height: 100%;
}

.rd-imp__mhead {
    position: sticky;
    top: 0;
    z-index: 5;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: calc(8px + env(safe-area-inset-top)) 16px 8px;
    background: var(--bg);
}

.rd-imp__round {
    width: 44px;
    height: 44px;
    border-radius: 22px;
    border: 0;
    background: var(--surface);
    color: var(--ink);
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: var(--shadow-sm);
    cursor: pointer;
    flex: none;
}

.rd-imp__mtitle {
    flex: 1;
    font-size: 16px;
    font-weight: 700;
}

.rd-imp__reset {
    height: 44px;
    border: 0;
    background: none;
    color: var(--ink2);
    font-size: 13px;
    font-weight: 700;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    cursor: pointer;
    padding: 0 4px;
}

.rd-imp__page {
    padding: 8px 24px 48px;
    display: flex;
    flex-direction: column;
    gap: 24px;
}

.rd-imp--desktop .rd-imp__page {
    max-width: 1280px;
    margin: 0 auto;
    padding: 24px 32px 64px;
    gap: 32px;
}

.rd-imp__dhead {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 16px;
}

.rd-imp__dtitle {
    display: flex;
    flex-direction: column;
    gap: 4px;
    align-items: flex-start;
}

.rd-imp__crumb {
    font-size: 14px;
    font-weight: 500;
    color: var(--ink2);
}

.rd-imp__back {
    min-height: 32px;
    border: 0;
    background: none;
    color: var(--ink2);
    font-size: 14px;
    font-weight: 700;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    cursor: pointer;
    padding: 0;
}

.rd-imp__h1d {
    margin: 0;
    font-size: 32px;
    line-height: 40px;
    font-weight: 700;
    letter-spacing: -0.02em;
}

.rd-imp__col {
    display: flex;
    flex-direction: column;
    gap: 20px;
    width: 100%;
}

.rd-imp--desktop .rd-imp__col {
    max-width: 640px;
    margin: 0 auto;
}

.rd-imp--desktop .rd-imp__col--wide {
    max-width: 880px;
}

/* start */
.rd-imp__start {
    display: flex;
    flex-direction: column;
    gap: 24px;
}

.rd-imp--desktop .rd-imp__start {
    display: grid;
    grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
    gap: 48px;
    align-items: start;
}

.rd-imp__start-main {
    display: flex;
    flex-direction: column;
    gap: 24px;
}

.rd-imp__intro {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.rd-imp__h1 {
    margin: 0;
    font-size: 28px;
    line-height: 34px;
    font-weight: 700;
    letter-spacing: -0.02em;
}

.rd-imp--desktop .rd-imp__h1 {
    font-size: 44px;
    line-height: 50px;
    letter-spacing: -0.025em;
}

.rd-imp__lead {
    margin: 0;
    font-size: 15px;
    line-height: 22px;
    font-weight: 500;
    color: var(--ink2);
}

.rd-imp--desktop .rd-imp__lead {
    font-size: 18px;
    line-height: 28px;
}

.rd-imp__url-card {
    background: var(--surface);
    border-radius: 24px;
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    box-shadow: var(--shadow);
}

.rd-imp--desktop .rd-imp__url-card {
    padding: 24px;
}

.rd-imp__field {
    display: flex;
    flex-direction: column;
    gap: 6px;
}

.rd-imp__label {
    font-size: 12px;
    font-weight: 700;
    color: var(--ink3);
}

.rd-imp__url {
    height: 52px;
    border-radius: 14px;
    border: 2px solid var(--line-strong);
    background: var(--bg);
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 0 12px;
    color: var(--ink2);
}

.rd-imp__url:focus-within {
    border-color: var(--accent);
}

.rd-imp__url-input {
    flex: 1;
    min-width: 0;
    border: 0;
    outline: 0;
    background: none;
    color: var(--ink);
    font-size: 15px;
    font-weight: 500;
}

.rd-imp__url-actions,
.rd-imp__row {
    display: flex;
    gap: 8px;
    align-items: center;
}

.rd-imp__url-actions .rd-btn {
    white-space: nowrap;
    padding: 0 14px;
    font-size: 14px;
}

.rd-imp__url-actions .rd-btn--primary {
    font-size: 15px;
}

.rd-imp__grow {
    flex: 1;
    min-width: 0;
}

.rd-imp__btn48 {
    min-height: 48px;
}

.rd-imp__btn52 {
    min-height: 52px;
    border-radius: 16px;
}

.rd-imp__btn56 {
    min-height: 56px;
    border-radius: 18px;
    font-size: 16px;
}

.rd-imp__other {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.rd-imp__h2 {
    margin: 0;
    font-size: 18px;
    font-weight: 700;
}

.rd-imp__h3 {
    margin: 0;
    font-size: 16px;
    font-weight: 700;
}

.rd-imp__way {
    min-height: 72px;
    border-radius: 20px;
    border: 0;
    background: var(--surface);
    color: var(--ink);
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 12px 16px;
    text-align: left;
    cursor: pointer;
    box-shadow: var(--shadow-sm);
}

.rd-imp__way-icon {
    width: 48px;
    height: 48px;
    border-radius: 14px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
}

.rd-imp__way-icon--purple { background: var(--purple-soft); color: var(--purple-ink); }
.rd-imp__way-icon--blue { background: var(--blue-soft); color: var(--blue-ink); }
.rd-imp__way-icon--yellow { background: var(--yellow-soft); color: var(--yellow-ink); }
.rd-imp__way-icon--green { background: var(--green-soft); color: var(--green-ink); }
.rd-imp__way-icon--accent { background: var(--accent-soft); color: var(--accent-ink); }

.rd-imp__way-text {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
}

.rd-imp__way-title {
    font-size: 15px;
    font-weight: 700;
}

.rd-imp__way-sub {
    font-size: 13px;
    font-weight: 500;
    color: var(--ink2);
    overflow-wrap: anywhere;
}

.rd-imp__way-chev {
    color: var(--ink3);
    flex: none;
}

/* panels */
.rd-imp__panel-head {
    display: flex;
    align-items: center;
    gap: 12px;
}

.rd-imp__panel {
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.rd-imp--desktop .rd-imp__panel {
    padding: 20px;
    border-radius: 24px;
}

.rd-imp__icon-link {
    background: var(--surface2);
    color: var(--ink2) !important;
}

.rd-imp__text {
    margin: 0;
    font-size: 15px;
    line-height: 22px;
    font-weight: 500;
    color: var(--ink2);
}

.rd-imp__steps-list {
    margin: 0;
    padding-left: 20px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    font-size: 15px;
    font-weight: 500;
}

.rd-imp__steps-list li > span {
    display: block;
    margin-bottom: 8px;
}

.rd-imp__bookmarklet {
    cursor: grab;
}

.rd-imp__apps {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
    gap: 8px;
}

.rd-imp__app {
    display: flex;
    align-items: center;
    background: var(--surface);
    border-radius: 14px;
    border: 1px solid var(--line-strong);
}

.rd-imp__app--on {
    border-color: var(--accent);
    background: var(--accent-soft);
}

.rd-imp__app-btn {
    flex: 1;
    min-width: 0;
    min-height: 48px;
    border: 0;
    background: none;
    color: var(--ink);
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 0 0 0 12px;
    font-size: 14px;
    font-weight: 700;
    text-align: left;
    cursor: pointer;
}

.rd-imp__app--on .rd-imp__app-btn {
    color: var(--accent-ink);
}

.rd-imp__app-help {
    width: 44px;
    height: 44px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--ink3) !important;
    flex: none;
}

.rd-imp__list {
    display: flex;
    flex-direction: column;
}

.rd-imp__list-item {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 10px 0;
    border-bottom: 1px solid var(--line);
    color: var(--ink) !important;
    text-decoration: none !important;
}

/* skeleton */
.rd-imp__skeleton {
    gap: 16px;
}

.rd-imp__reading {
    font-size: 14px;
    font-weight: 700;
    color: var(--accent-ink);
}

.rd-imp__sk {
    border-radius: 8px;
    background: var(--surface2);
    animation: rd-imp-pulse 1.4s ease-in-out infinite;
}

.rd-imp__sk--img {
    width: 100%;
    aspect-ratio: 16 / 9;
    border-radius: 24px;
}

.rd-imp__sk-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
}

.rd-imp__sk-grid .rd-imp__sk {
    border-radius: 16px;
}

@keyframes rd-imp-pulse {
    50% {
        opacity: .55;
    }
}

/* preview */
.rd-imp__preview-media,
.rd-imp__preview-info {
    display: flex;
    flex-direction: column;
    gap: 20px;
}

.rd-imp--desktop .rd-imp__col.rd-imp__preview {
    max-width: 1120px;
    display: grid;
    grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
    gap: 40px;
    align-items: start;
}

.rd-imp__found {
    align-self: flex-start;
    font-size: 12px;
    font-weight: 700;
    color: var(--green-ink);
    background: var(--green-soft);
    padding: 6px 10px;
    border-radius: 999px;
}

.rd-imp__photo {
    width: 100%;
    aspect-ratio: 16 / 9;
    border-radius: 24px;
    background: #E8D5C4;
    font-size: 13px;
}

.rd-imp__photo--sm {
    max-width: 420px;
    border-radius: 20px;
}

.rd-imp__title-block {
    display: flex;
    flex-direction: column;
    gap: 6px;
}

.rd-imp__title {
    margin: 0;
    font-size: 26px;
    line-height: 32px;
    font-weight: 700;
    letter-spacing: -0.02em;
}

.rd-imp__meta {
    font-size: 14px;
    font-weight: 500;
    color: var(--ink2);
}

.rd-imp__stats {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
}

.rd-imp__stat {
    background: var(--surface);
    border-radius: 16px;
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 2px;
    box-shadow: var(--shadow-sm);
}

.rd-imp__stat-num {
    font-size: 22px;
    font-weight: 700;
}

.rd-imp__stat-label {
    font-size: 12px;
    font-weight: 500;
    color: var(--ink2);
}

.rd-imp__actions {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

/* edit */
.rd-imp__grid2 {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
    gap: 0 8px;
}

.rd-imp__steps-head {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding-top: 4px;
}

.rd-imp__tools {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
}

.rd-imp__tool {
    height: 36px;
    padding: 0 12px;
    border-radius: 999px;
    border: 1px solid var(--line-strong);
    background: var(--surface);
    color: var(--ink2);
    font-size: 13px;
    font-weight: 700;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    cursor: pointer;
}

.rd-imp__ai {
    border-radius: 999px !important;
    height: 36px !important;
    border: 1px solid var(--line-strong) !important;
    background: var(--surface) !important;
    color: var(--ink2) !important;
    box-shadow: none !important;
    font-size: 13px !important;
    letter-spacing: normal !important;
}

.rd-imp__step {
    padding: 8px 16px 16px;
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.rd-imp__step-head {
    display: flex;
    align-items: center;
    gap: 10px;
}

.rd-imp__step-num {
    width: 28px;
    height: 28px;
    border-radius: 14px;
    background: var(--inverse);
    color: var(--on-inverse);
    font-size: 13px;
    font-weight: 700;
    display: flex;
    align-items: center;
    justify-content: center;
    flex: none;
}

.rd-imp__step-title {
    flex: 1;
    font-size: 16px;
    font-weight: 700;
}

.rd-imp__step-body {
    display: grid;
    gap: 12px;
}

.rd-imp--desktop .rd-imp__step-body {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    align-items: start;
}

.rd-imp__icon-btn {
    width: 44px;
    height: 44px;
    border: 0;
    border-radius: 12px;
    background: none;
    color: var(--ink2);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex: none;
}

.rd-imp__icon-btn--sm {
    width: 36px;
    height: 36px;
    color: var(--ink3);
}

.rd-imp__ings {
    display: flex;
    flex-direction: column;
    min-height: 44px;
    border: 1px dashed transparent;
}

.rd-imp__ing {
    display: flex;
    align-items: center;
    gap: 4px;
    min-height: 44px;
    border-bottom: 1px solid var(--line);
}

.rd-imp-grip {
    width: 24px;
    height: 36px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--ink3);
    cursor: grab;
    flex: none;
}

.rd-imp__ing-text {
    flex: 1;
    min-width: 0;
    min-height: 44px;
    border: 0;
    background: none;
    color: var(--ink);
    display: flex;
    align-items: center;
    gap: 8px;
    text-align: left;
    padding: 0;
    cursor: pointer;
    font-size: 14px;
}

.rd-imp__ing-amount {
    width: 72px;
    flex: none;
    font-weight: 700;
}

.rd-imp__ing-food {
    flex: 1;
    min-width: 0;
    font-weight: 500;
}

.rd-imp__ing-note {
    color: var(--ink2);
}

.rd-imp__instr {
    width: 100%;
    border-radius: 12px;
    border: 1px solid var(--line-strong);
    background: var(--bg);
    color: var(--ink);
    padding: 10px 12px;
    font-size: 14px;
    font-weight: 500;
    line-height: 20px;
    resize: vertical;
    outline: 0;
}

.rd-imp__instr:focus-visible {
    outline: 2px solid var(--accent-ink);
    outline-offset: 1px;
}

.rd-imp__add-step {
    height: 52px;
    border-radius: 16px;
    border: 2px dashed var(--line-strong);
    background: transparent;
    color: var(--ink2);
    font-size: 15px;
    font-weight: 700;
    cursor: pointer;
}

.rd-imp__bar {
    position: sticky;
    bottom: 0;
    z-index: 3;
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    padding: 12px 0 calc(12px + env(safe-area-inset-bottom));
    background: var(--bg);
    border-top: 1px solid var(--line);
}

.rd-imp__danger {
    color: var(--red-ink);
}
</style>

<style>
/* render-function parts of the import page (global, prefixed) */
.rd-imp-error {
    border-radius: 16px;
    padding: 12px 14px;
    background: var(--yellow-soft);
    color: var(--yellow-ink);
    display: flex;
    flex-direction: column;
    gap: 6px;
    align-items: flex-start;
    font-size: 14px;
    font-weight: 500;
}

.rd-imp-error p,
.rd-imp-dup p {
    margin: 0;
    color: var(--ink);
}

.rd-imp-dup {
    border-radius: 16px;
    padding: 12px 14px;
    background: var(--blue-soft);
    color: var(--blue-ink);
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-size: 14px;
    font-weight: 500;
}

.rd-imp-dup__list {
    display: flex;
    flex-direction: column;
}

.rd-imp-dup__link {
    min-height: 36px;
    display: flex;
    align-items: center;
    color: var(--blue-ink) !important;
    font-weight: 700;
    text-decoration: underline !important;
}

.rd-imp-images {
    display: flex;
    gap: 8px;
    overflow-x: auto;
    scrollbar-width: none;
    padding: 2px;
}

.rd-imp-images .rd-imp-images__item {
    width: 72px;
    height: 72px;
    flex: none;
    border-radius: 14px;
    border: 2px solid transparent;
    padding: 0;
    overflow: hidden;
    background: var(--surface2);
    cursor: pointer;
}

.rd-imp-images .rd-imp-images__item--on {
    border-color: var(--accent);
}

.rd-imp-images__item img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
}

.rd-imp-kw {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.rd-imp-kw__label {
    font-size: 12px;
    font-weight: 700;
    letter-spacing: .08em;
    text-transform: uppercase;
    color: var(--ink3);
}

.rd-imp-kw__list {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
}

.rd-imp-kw .rd-imp-kw__chip,
.rd-imp-kw .rd-imp-kw__add {
    height: 36px;
    padding: 0 12px;
    border-radius: 999px;
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
    font-family: inherit;
    background: var(--surface);
    color: var(--ink2);
    border: 1px solid var(--line-strong);
}

.rd-imp-kw .rd-imp-kw__chip--on {
    background: var(--inverse);
    color: var(--on-inverse);
    border-color: var(--inverse);
}

.rd-imp-kw .rd-imp-kw__add {
    border-style: dashed;
    background: transparent;
}
</style>
