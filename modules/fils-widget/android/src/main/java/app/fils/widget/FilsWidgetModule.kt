package app.fils.widget

import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class FilsWidgetModule : Module() {
  private val context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("FilsWidget")

    Function("update") { spent: Double, budget: Double, cycleEnd: Double ->
      FilsWidgetProvider.save(context, spent.toLong(), budget.toLong(), cycleEnd.toLong())
    }
  }
}
