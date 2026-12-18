package com.ledger.dmk.samplern

import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate
import android.os.Bundle;
import expo.modules.ReactActivityDelegateWrapper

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
      ReactActivityDelegateWrapper(this, BuildConfig.IS_NEW_ARCHITECTURE_ENABLED, object : DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled) {
        // The e2e tests pass launch arguments: the context module origin
        // token, so it is never built into the app, and the mock server
        // session to start on.
        override fun getLaunchOptions(): Bundle? {
          val options = Bundle()
          for (key in listOf("originToken", "mockServerUrl", "mockServerToken")) {
            this@MainActivity.intent.getStringExtra(key)?.let {
              options.putString(key, it)
            }
          }
          return if (options.isEmpty) null else options
        }
      })


  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(null)
  }
}
