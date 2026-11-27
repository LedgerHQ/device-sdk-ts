package com.ledger.dmk.samplern

import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate
import android.os.Bundle;

class MainActivity : ReactActivity() {

  /**
   * Returns the name of the main component registered from JavaScript. This is used to schedule
   * rendering of the component.
   */
  override fun getMainComponentName(): String = "mobile"

  /**
   * Returns the instance of the [ReactActivityDelegate]. We use [DefaultReactActivityDelegate]
   * which allows you to enable New Architecture with a single boolean flags [fabricEnabled]
   */
  override fun createReactActivityDelegate(): ReactActivityDelegate =
      object : DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled) {
        // The e2e tests pass the context module origin token as a launch
        // argument, so it is never built into the app.
        override fun getLaunchOptions(): Bundle? =
            this@MainActivity.intent.getStringExtra("originToken")?.let {
              Bundle().apply { putString("originToken", it) }
            }
      }


  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(null)
  }
}
